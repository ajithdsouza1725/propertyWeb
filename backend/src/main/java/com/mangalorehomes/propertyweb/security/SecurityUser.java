package com.mangalorehomes.propertyweb.security;

import java.util.Collection;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

public class SecurityUser implements UserDetails {
  private final Long id;
  private final String username;
  private final String passwordHash;
  private final UserRole role;
  private final UserStatus status;
  private final java.time.Instant tokensValidAfter;

  public SecurityUser(
      Long id, String username, String passwordHash, UserRole role, UserStatus status) {
    this(id, username, passwordHash, role, status, null);
  }

  public SecurityUser(
      Long id,
      String username,
      String passwordHash,
      UserRole role,
      UserStatus status,
      java.time.Instant tokensValidAfter) {
    this.id = id;
    this.username = username;
    this.passwordHash = passwordHash;
    this.role = role;
    this.status = status;
    this.tokensValidAfter = tokensValidAfter;
  }

  /** A token issued before this moment (a password change) is no longer accepted. */
  public boolean acceptsTokenIssuedAt(java.util.Date issuedAt) {
    if (tokensValidAfter == null) return true;
    if (issuedAt == null) return false;
    return !issuedAt.toInstant().isBefore(tokensValidAfter);
  }

  public Long id() {
    return id;
  }

  public UserRole role() {
    return role;
  }

  @Override
  public Collection<? extends GrantedAuthority> getAuthorities() {
    return List.of(new SimpleGrantedAuthority("ROLE_" + role.name().toUpperCase()));
  }

  @Override
  public String getPassword() {
    return passwordHash;
  }

  @Override
  public String getUsername() {
    return username;
  }

  @Override
  public boolean isAccountNonExpired() {
    return true;
  }

  @Override
  public boolean isAccountNonLocked() {
    return status != UserStatus.blocked;
  }

  @Override
  public boolean isCredentialsNonExpired() {
    return true;
  }

  @Override
  public boolean isEnabled() {
    return status == UserStatus.active;
  }
}

