package com.mangalorehomes.propertyweb.messaging;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Sends every new lead (property enquiry, contact form) to an outside CRM such as Leadrat, as a
 * JSON POST to {@code LEAD_WEBHOOK_URL}. Off when the URL is empty.
 *
 * <ul>
 *   <li>{@code LEAD_WEBHOOK_SECRET}: when set, the body is signed with HMAC-SHA256 and sent as
 *       {@code X-RohanReality-Signature: sha256=<hex>} so the receiver can check it came from us.</li>
 *   <li>{@code LEAD_WEBHOOK_HEADER}: one extra header, "Name: value", for CRMs that take an API key
 *       in a header (for example {@code API-Key: abc123}).</li>
 * </ul>
 *
 * Delivery runs in the background with 3 tries (after 0s, 10s, 60s), so a slow or down CRM never
 * delays or fails the visitor's form. Leads are always saved in our own database first.
 */
@Component
public class LeadWebhook {
  private static final Logger log = LoggerFactory.getLogger(LeadWebhook.class);
  private static final long[] RETRY_DELAYS_MS = {0, 10_000, 60_000};

  private final String url;
  private final String secret;
  private final String headerName;
  private final String headerValue;
  private final String siteUrl;
  private final ObjectMapper json;
  private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
  private final ExecutorService pool = Executors.newVirtualThreadPerTaskExecutor();

  public LeadWebhook(
      @Value("${app.lead-webhook.url:}") String url,
      @Value("${app.lead-webhook.secret:}") String secret,
      @Value("${app.lead-webhook.header:}") String header,
      @Value("${app.mail.frontend-base-url:http://localhost:3000}") String siteUrl,
      ObjectMapper json) {
    this.url = url == null ? "" : url.trim();
    this.secret = secret == null ? "" : secret.trim();
    int colon = header == null ? -1 : header.indexOf(':');
    this.headerName = colon > 0 ? header.substring(0, colon).trim() : null;
    this.headerValue = colon > 0 ? header.substring(colon + 1).trim() : null;
    this.siteUrl = siteUrl.replaceAll("/$", "");
    this.json = json;
    if (!this.url.isEmpty() && !this.url.startsWith("https://") && !this.url.startsWith("http://localhost")) {
      throw new IllegalStateException("LEAD_WEBHOOK_URL must use https:// (lead details are personal data).");
    }
  }

  public boolean isEnabled() {
    return !url.isEmpty();
  }

  /** Builds the standard lead payload. {@code property} may be null (contact form). */
  public Map<String, Object> lead(
      String event, long id, String name, String phone, String email, String message, String source,
      com.mangalorehomes.propertyweb.properties.PropertyEntity property) {
    var m = new LinkedHashMap<String, Object>();
    m.put("event", event);
    m.put("id", id);
    m.put("createdAt", Instant.now().toString());
    m.put("name", name);
    m.put("phone", phone);
    m.put("email", email);
    m.put("message", message);
    m.put("source", source);
    if (property != null) {
      var p = new LinkedHashMap<String, Object>();
      p.put("id", property.id);
      p.put("title", property.title);
      p.put("listingCode", property.listingCode);
      p.put("price", property.price);
      p.put("purpose", property.purpose == null ? null : property.purpose.name());
      p.put("locality", property.locality == null ? null : property.locality.name);
      p.put("url", siteUrl + "/property/" + property.slug);
      m.put("property", p);
    }
    return m;
  }

  /** Queues the lead for delivery; returns at once. Does nothing when the webhook is off. */
  public void send(Map<String, Object> payload) {
    if (!isEnabled()) return;
    final byte[] body;
    try {
      body = json.writeValueAsBytes(payload);
    } catch (Exception e) {
      log.warn("[lead-webhook] could not serialise lead: {}", e.toString());
      return;
    }
    pool.submit(() -> deliver(body, String.valueOf(payload.get("event")), payload.get("id")));
  }

  private void deliver(byte[] body, String event, Object id) {
    for (int attempt = 0; attempt < RETRY_DELAYS_MS.length; attempt++) {
      try {
        if (RETRY_DELAYS_MS[attempt] > 0) Thread.sleep(RETRY_DELAYS_MS[attempt]);
        var req = HttpRequest.newBuilder(URI.create(url))
            .timeout(Duration.ofSeconds(15))
            .header("Content-Type", "application/json")
            .header("User-Agent", "RohanReality-LeadWebhook/1")
            .header("X-RohanReality-Event", event);
        if (!secret.isEmpty()) req.header("X-RohanReality-Signature", "sha256=" + hmac(body));
        if (headerName != null && !headerName.isEmpty()) req.header(headerName, headerValue);
        var res = http.send(req.POST(HttpRequest.BodyPublishers.ofByteArray(body)).build(),
            HttpResponse.BodyHandlers.discarding());
        if (res.statusCode() / 100 == 2) {
          log.info("[lead-webhook] {} #{} delivered", event, id);
          return;
        }
        log.warn("[lead-webhook] {} #{} attempt {} got HTTP {}", event, id, attempt + 1, res.statusCode());
        if (res.statusCode() / 100 == 4 && res.statusCode() != 429) return; // our request is wrong: retrying will not help
      } catch (InterruptedException e) {
        Thread.currentThread().interrupt();
        return;
      } catch (Exception e) {
        log.warn("[lead-webhook] {} #{} attempt {} failed: {}", event, id, attempt + 1, e.toString());
      }
    }
    log.error("[lead-webhook] {} #{} not delivered after {} tries", event, id, RETRY_DELAYS_MS.length);
  }

  private String hmac(byte[] body) throws Exception {
    var mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
    return HexFormat.of().formatHex(mac.doFinal(body));
  }
}
