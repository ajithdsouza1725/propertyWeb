package com.mangalorehomes.propertyweb.notifications;

import com.mangalorehomes.propertyweb.messaging.PushService;
import com.mangalorehomes.propertyweb.security.UserRole;
import com.mangalorehomes.propertyweb.users.UserRepository;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InAppNotificationService {
  private static final Logger log = LoggerFactory.getLogger(InAppNotificationService.class);

  private final NotificationRepository notifications;
  private final UserRepository users;
  private final PushService push;

  public InAppNotificationService(NotificationRepository notifications, UserRepository users, PushService push) {
    this.notifications = notifications;
    this.users = users;
    this.push = push;
  }

  /** Saves an in-app notification and also sends it to the person's devices as a push alert. */
  @Transactional
  public void notifyUser(long userId, String title, String message) {
    notifyUser(userId, title, message, null);
  }

  /** As above; {@code url} is the site path a tap on the push alert opens (default: the person's home panel). */
  @Transactional
  public void notifyUser(long userId, String title, String message, String url) {
    var u = users.findById(userId).orElse(null);
    if (u == null) return;
    var n = new NotificationEntity();
    n.user = u;
    n.title = title == null ? "Update" : title;
    n.message = message == null ? "" : message;
    n.isRead = false;
    n.createdAt = Instant.now();
    notifications.save(n);
    try {
      String target = url != null && url.startsWith("/") ? url : homeFor(u.role);
      push.sendToUserAsync(userId, n.title, n.message, target);
    } catch (RuntimeException e) {
      // Push is best effort; the in-app notification is already saved.
      log.warn("[push] could not queue alert for user {}: {}", userId, e.toString());
    }
  }

  static String homeFor(UserRole role) {
    if (role == null) return "/account";
    return switch (role) {
      case admin -> "/admin";
      case sales -> "/sales/leads";
      case owner, agent -> "/seller";
      default -> "/account";
    };
  }
}
