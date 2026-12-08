package com.mangalorehomes.propertyweb.api;

import jakarta.servlet.http.HttpServletRequest;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Small in-memory fixed-window limiter (single instance). Keys are free-form, e.g.
 * "login-fail:user@x.com" or "signup:1.2.3.4". Replace with Redis if the API is scaled out.
 */
@Component
public class RateLimiter {
  private record Window(long start, int count) {}

  private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();

  /** Counts one hit and throws 429 once more than {@code max} hits fall in {@code windowMs}. */
  public void hit(String key, int max, long windowMs, String message) {
    long now = System.currentTimeMillis();
    var w = windows.compute(key, (k, old) ->
        old == null || now - old.start() > windowMs ? new Window(now, 1) : new Window(old.start(), old.count() + 1));
    if (w.count() > max) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, message);
  }

  /** Throws 429 if {@code key} already has more than {@code max} hits, without counting a new one. */
  public void check(String key, int max, long windowMs, String message) {
    var w = windows.get(key);
    if (w != null && System.currentTimeMillis() - w.start() <= windowMs && w.count() >= max) {
      throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, message);
    }
  }

  public void reset(String key) {
    windows.remove(key);
  }

  /** Drop windows older than an hour so the map cannot grow without bound. */
  @Scheduled(fixedDelay = 10 * 60 * 1000)
  void evictOld() {
    long cutoff = System.currentTimeMillis() - 60 * 60 * 1000;
    windows.entrySet().removeIf(e -> e.getValue().start() < cutoff);
  }

  /**
   * Client IP for rate limiting. Browser calls arrive through our Next.js server, which sets
   * X-Forwarded-For to the visitor's address. That header is only trusted when the direct
   * peer is on a private/loopback network (our own proxy); a client calling the API directly
   * cannot spoof its IP by sending the header itself.
   */
  public static String clientIp(HttpServletRequest req) {
    String remote = req.getRemoteAddr();
    String xff = req.getHeader("X-Forwarded-For");
    if (xff != null && !xff.isBlank() && isTrustedProxy(remote)) return xff.split(",")[0].trim();
    return remote;
  }

  static boolean isTrustedProxy(String addr) {
    if (addr == null) return false;
    try {
      var a = java.net.InetAddress.getByName(addr);
      return a.isLoopbackAddress() || a.isSiteLocalAddress() || a.isLinkLocalAddress()
          || (a instanceof java.net.Inet6Address && (a.getAddress()[0] & 0xFE) == 0xFC);
    } catch (java.net.UnknownHostException e) {
      return false;
    }
  }
}
