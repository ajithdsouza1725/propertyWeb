package com.mangalorehomes.propertyweb.messaging;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.interfaces.ECPrivateKey;
import java.security.interfaces.ECPublicKey;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Semaphore;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Browser push notifications. Keys come from PUSH_VAPID_* or are generated once and kept in
 * app_secrets. Sending never blocks or fails the caller: it runs on a background executor after
 * the surrounding transaction commits.
 */
@Service
public class PushService {
  private static final Logger log = LoggerFactory.getLogger(PushService.class);
  /** Push services used by Chrome/Edge/Android, Firefox, Safari (macOS/iOS) and Windows. */
  private static final List<String> KNOWN_HOST_SUFFIXES =
      List.of(".googleapis.com", ".mozilla.com", ".push.apple.com", ".notify.windows.com", ".mozaws.net");
  private static final int MAX_SUBSCRIPTIONS_PER_USER = 10;
  private static final int MAX_FAILURES = 5;

  private final JdbcTemplate jdbc;
  private final ObjectMapper json;
  private final AppSecretStore secrets;
  private final String subject;
  private final Set<String> extraHosts;
  private final String envPublic;
  private final String envPrivate;
  private final HttpClient http =
      HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
  private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();
  /** At most this many push sends in flight at once. */
  private final Semaphore inFlight = new Semaphore(16);

  private volatile ECPublicKey vapidPublic;
  private volatile ECPrivateKey vapidPrivate;
  private volatile String vapidPublicB64;
  private volatile String keySource = "none";

  public PushService(
      JdbcTemplate jdbc,
      ObjectMapper json,
      AppSecretStore secrets,
      @Value("${app.push.vapid-public-key:}") String envPublic,
      @Value("${app.push.vapid-private-key:}") String envPrivate,
      @Value("${app.push.vapid-subject:mailto:admin@rohanreality.local}") String subject,
      @Value("${app.push.extra-endpoint-hosts:}") String extraHosts) {
    this.jdbc = jdbc;
    this.json = json;
    this.secrets = secrets;
    this.envPublic = envPublic == null ? "" : envPublic.trim();
    this.envPrivate = envPrivate == null ? "" : envPrivate.trim();
    this.subject = subject == null || subject.isBlank() ? "mailto:admin@rohanreality.local" : subject.trim();
    this.extraHosts =
        Arrays.stream((extraHosts == null ? "" : extraHosts).split(","))
            .map(s -> s.trim().toLowerCase(Locale.ROOT))
            .filter(s -> !s.isEmpty())
            .collect(java.util.stream.Collectors.toSet());
  }

  // ── Keys ────────────────────────────────────────────────────

  private synchronized void ensureKeys() {
    if (vapidPrivate != null) return;
    String pub;
    String priv;
    if (!envPublic.isEmpty() && !envPrivate.isEmpty()) {
      pub = envPublic;
      priv = envPrivate;
      keySource = "env";
    } else {
      // Generate once; both halves are stored together so a race cannot mix two key pairs.
      String pair =
          secrets.getOrCreate(
              "vapid_keypair",
              () -> {
                var kp = WebPushCrypto.generateKeyPair();
                return WebPushCrypto.b64url(WebPushCrypto.rawPublicKey((ECPublicKey) kp.getPublic()))
                    + "."
                    + WebPushCrypto.b64url(WebPushCrypto.rawPrivateKey((ECPrivateKey) kp.getPrivate()));
              });
      var parts = pair.split("\\.");
      pub = parts[0];
      priv = parts[1];
      keySource = "generated";
    }
    var p = WebPushCrypto.publicKeyFromRaw(WebPushCrypto.unb64url(pub));
    var s = WebPushCrypto.privateKeyFromRaw(WebPushCrypto.unb64url(priv));
    vapidPublic = p;
    vapidPublicB64 = WebPushCrypto.b64url(WebPushCrypto.rawPublicKey(p));
    vapidPrivate = s;
  }

  /** Application server key for PushManager.subscribe (base64url, uncompressed P-256 point). */
  public String publicKey() {
    ensureKeys();
    return vapidPublicB64;
  }

  public Map<String, Object> status() {
    var m = new LinkedHashMap<String, Object>();
    try {
      ensureKeys();
      m.put("ready", true);
      m.put("keySource", keySource);
    } catch (RuntimeException e) {
      m.put("ready", false);
      m.put("error", e.getMessage());
    }
    m.put("subject", subject);
    Long n = jdbc.queryForObject("select count(*) from push_subscriptions", Long.class);
    m.put("devices", n == null ? 0 : n);
    return m;
  }

  // ── Subscriptions ───────────────────────────────────────────

  public void subscribe(long userId, String endpoint, String p256dh, String auth, String userAgent) {
    if (endpoint == null || endpoint.isBlank() || endpoint.length() > 2000) {
      throw new IllegalArgumentException("Invalid push endpoint.");
    }
    checkEndpoint(endpoint.trim());
    byte[] key;
    byte[] secret;
    try {
      key = WebPushCrypto.unb64url(p256dh == null ? "" : p256dh);
      secret = WebPushCrypto.unb64url(auth == null ? "" : auth);
    } catch (IllegalArgumentException e) {
      throw new IllegalArgumentException("Invalid push keys.");
    }
    if (secret.length != 16) throw new IllegalArgumentException("Invalid push keys.");
    WebPushCrypto.publicKeyFromRaw(key); // throws on a bad point
    String ua = userAgent == null ? null : userAgent.length() > 400 ? userAgent.substring(0, 400) : userAgent;
    jdbc.update(
        "insert into push_subscriptions (user_id, endpoint, p256dh, auth, user_agent) values (?, ?, ?, ?, ?) "
            + "on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, "
            + "auth = excluded.auth, user_agent = excluded.user_agent, failure_count = 0",
        userId, endpoint.trim(), WebPushCrypto.b64url(key), WebPushCrypto.b64url(secret), ua);
    // Keep the newest few devices per person.
    jdbc.update(
        "delete from push_subscriptions where user_id = ? and id not in "
            + "(select id from push_subscriptions where user_id = ? order by created_at desc, id desc limit ?)",
        userId, userId, MAX_SUBSCRIPTIONS_PER_USER);
  }

  public void unsubscribe(long userId, String endpoint) {
    if (endpoint == null) return;
    jdbc.update("delete from push_subscriptions where user_id = ? and endpoint = ?", userId, endpoint.trim());
  }

  /** Only real push services (https) are contacted, so the endpoint cannot be used to probe the network. */
  void checkEndpoint(String endpoint) {
    URI uri;
    try {
      uri = URI.create(endpoint);
    } catch (IllegalArgumentException e) {
      throw new IllegalArgumentException("Invalid push endpoint.");
    }
    String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
    if (extraHosts.contains(host)) return; // testing only (PUSH_EXTRA_ENDPOINT_HOSTS)
    if (!"https".equalsIgnoreCase(uri.getScheme())) throw new IllegalArgumentException("Invalid push endpoint.");
    boolean known = KNOWN_HOST_SUFFIXES.stream().anyMatch(s -> host.endsWith(s) || host.equals(s.substring(1)));
    if (!known) throw new IllegalArgumentException("This browser's push service is not supported.");
  }

  // ── Sending ────────────────────────────────────────────────

  private record Sub(long id, String endpoint, String p256dh, String auth) {}

  /**
   * Queue a push to every device of {@code userId}. Runs after the current transaction commits
   * (or right away when there is none) and never throws.
   */
  public void sendToUserAsync(long userId, String title, String body, String url) {
    Runnable task = () -> executor.execute(() -> safeSend(userId, title, body, url));
    if (TransactionSynchronizationManager.isSynchronizationActive()) {
      TransactionSynchronizationManager.registerSynchronization(
          new TransactionSynchronization() {
            @Override
            public void afterCommit() {
              task.run();
            }
          });
    } else {
      task.run();
    }
  }

  private void safeSend(long userId, String title, String body, String url) {
    try {
      sendToUser(userId, title, body, url);
    } catch (RuntimeException e) {
      log.warn("[push] sending to user {} failed: {}", userId, e.toString());
    }
  }

  /** Sends synchronously; returns how many devices accepted the message. */
  public int sendToUser(long userId, String title, String body, String url) {
    var subs =
        jdbc.query(
            "select id, endpoint, p256dh, auth from push_subscriptions where user_id = ?",
            (rs, i) -> new Sub(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4)),
            userId);
    if (subs.isEmpty()) return 0;
    byte[] payload;
    try {
      var m = new LinkedHashMap<String, Object>();
      m.put("title", truncate(title == null ? "RohanReality" : title, 120));
      m.put("body", truncate(body == null ? "" : body, 600));
      m.put("url", url == null || !url.startsWith("/") ? "/" : url);
      payload = json.writeValueAsString(m).getBytes(StandardCharsets.UTF_8);
    } catch (Exception e) {
      return 0;
    }
    int ok = 0;
    for (var s : subs) {
      if (deliver(s, payload)) ok++;
    }
    return ok;
  }

  private static String truncate(String s, int max) {
    return s.length() <= max ? s : s.substring(0, max - 1) + "…";
  }

  private boolean deliver(Sub s, byte[] payload) {
    boolean acquired = false;
    try {
      ensureKeys();
      inFlight.acquire();
      acquired = true;
      URI uri = URI.create(s.endpoint());
      String audience = uri.getScheme() + "://" + uri.getHost() + (uri.getPort() == -1 ? "" : ":" + uri.getPort());
      String jwt = WebPushCrypto.vapidJwt(audience, subject, Instant.now().getEpochSecond() + 12 * 3600, vapidPrivate);
      byte[] body = WebPushCrypto.encrypt(payload, WebPushCrypto.unb64url(s.p256dh()), WebPushCrypto.unb64url(s.auth()));
      var req =
          HttpRequest.newBuilder(uri)
              .timeout(Duration.ofSeconds(15))
              .header("Authorization", "vapid t=" + jwt + ", k=" + vapidPublicB64)
              .header("Content-Encoding", "aes128gcm")
              .header("Content-Type", "application/octet-stream")
              .header("TTL", "86400")
              .header("Urgency", "normal")
              .POST(HttpRequest.BodyPublishers.ofByteArray(body))
              .build();
      var res = http.send(req, HttpResponse.BodyHandlers.ofString());
      int code = res.statusCode();
      if (code / 100 == 2) {
        jdbc.update("update push_subscriptions set last_success_at = now(), failure_count = 0 where id = ?", s.id());
        return true;
      }
      if (code == 404 || code == 410) {
        // The browser unsubscribed or the subscription expired.
        jdbc.update("delete from push_subscriptions where id = ?", s.id());
        log.info("[push] removed expired subscription {} (HTTP {})", s.id(), code);
        return false;
      }
      log.warn("[push] subscription {} rejected: HTTP {} {}", s.id(), code, truncate(String.valueOf(res.body()), 300));
      markFailure(s.id());
      return false;
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      return false;
    } catch (Exception e) {
      log.warn("[push] subscription {} failed: {}", s.id(), e.toString());
      markFailure(s.id());
      return false;
    } finally {
      if (acquired) inFlight.release();
    }
  }

  private void markFailure(long id) {
    jdbc.update("update push_subscriptions set failure_count = failure_count + 1 where id = ?", id);
    jdbc.update("delete from push_subscriptions where id = ? and failure_count >= ?", id, MAX_FAILURES);
  }
}
