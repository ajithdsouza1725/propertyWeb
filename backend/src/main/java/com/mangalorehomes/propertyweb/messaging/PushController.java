package com.mangalorehomes.propertyweb.messaging;

import com.mangalorehomes.propertyweb.api.RateLimiter;
import com.mangalorehomes.propertyweb.security.SecurityUser;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Web push: the public VAPID key and per-device subscribe / unsubscribe. */
@RestController
public class PushController {
  private final PushService push;
  private final RateLimiter limiter;

  public PushController(PushService push, RateLimiter limiter) {
    this.push = push;
    this.limiter = limiter;
  }

  public record Keys(String p256dh, String auth) {}

  public record SubscribeRequest(String endpoint, Keys keys) {}

  public record UnsubscribeRequest(String endpoint) {}

  @GetMapping("/api/public/push/key")
  public Map<String, Object> key() {
    return Map.of("publicKey", push.publicKey());
  }

  @PostMapping("/api/account/push/subscribe")
  @PreAuthorize("isAuthenticated()")
  public Map<String, Object> subscribe(
      @AuthenticationPrincipal SecurityUser me, @RequestBody SubscribeRequest req, HttpServletRequest http) {
    limiter.hit("push-sub:" + me.id(), 30, 60 * 60 * 1000L, "Too many requests. Please try again later.");
    if (req == null || req.keys() == null) throw new IllegalArgumentException("Invalid push subscription.");
    push.subscribe(me.id(), req.endpoint(), req.keys().p256dh(), req.keys().auth(), http.getHeader(HttpHeaders.USER_AGENT));
    return Map.of("ok", true);
  }

  @PostMapping("/api/account/push/unsubscribe")
  @PreAuthorize("isAuthenticated()")
  public Map<String, Object> unsubscribe(@AuthenticationPrincipal SecurityUser me, @RequestBody UnsubscribeRequest req) {
    push.unsubscribe(me.id(), req == null ? null : req.endpoint());
    return Map.of("ok", true);
  }

  /** Sends a test alert to the caller's own devices. */
  @PostMapping("/api/account/push/test")
  @PreAuthorize("isAuthenticated()")
  public Map<String, Object> test(@AuthenticationPrincipal SecurityUser me) {
    limiter.hit("push-test:" + me.id(), 5, 10 * 60 * 1000L, "Please wait a few minutes before sending another test.");
    int n = push.sendToUser(me.id(), "Alerts are on", "You will get RohanReality updates on this device.", "/");
    return Map.of("delivered", n);
  }
}
