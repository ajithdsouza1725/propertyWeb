package com.mangalorehomes.propertyweb.security;

public enum UserRole {
  buyer,
  owner,
  agent,
  admin,
  /** Staff who work leads assigned by the admin. Created only by an admin. */
  sales
}

