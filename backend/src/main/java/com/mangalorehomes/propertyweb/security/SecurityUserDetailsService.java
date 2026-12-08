package com.mangalorehomes.propertyweb.security;

import com.mangalorehomes.propertyweb.users.UserEntity;
import com.mangalorehomes.propertyweb.users.UserRepository;
import java.util.Optional;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class SecurityUserDetailsService implements UserDetailsService {
  private final UserRepository users;

  public SecurityUserDetailsService(UserRepository users) {
    this.users = users;
  }

  /**
   * Login lookup: email or phone. (It used to treat any all-digit value as a user id, which
   * broke every phone-number login because phones are all digits.)
   */
  @Override
  public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
    if (username == null || username.isBlank()) throw new UsernameNotFoundException("User not found");
    var id = username.trim();
    Optional<UserEntity> u = id.contains("@") ? users.findByEmailIgnoreCase(id) : users.findByPhone(id);
    return toSecurityUser(u.orElseThrow(() -> new UsernameNotFoundException("User not found")));
  }

  /** Lookup for an already-issued JWT, whose subject is the user id. */
  public SecurityUser loadUserById(long userId) throws UsernameNotFoundException {
    return toSecurityUser(users.findById(userId).orElseThrow(() -> new UsernameNotFoundException("User not found")));
  }

  private static SecurityUser toSecurityUser(UserEntity user) {
    String principal = user.email != null ? user.email : user.phone;
    if (principal == null) principal = String.valueOf(user.id);
    return new SecurityUser(
        user.id, principal, user.passwordHash, user.role, user.status, user.tokensValidAfter);
  }
}

