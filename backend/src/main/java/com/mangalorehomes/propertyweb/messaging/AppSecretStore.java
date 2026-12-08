package com.mangalorehomes.propertyweb.messaging;

import java.util.Optional;
import java.util.function.Supplier;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Small key/value store (table app_secrets) for secrets the server generates itself. */
@Component
public class AppSecretStore {
  private final JdbcTemplate jdbc;

  public AppSecretStore(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public Optional<String> get(String name) {
    return jdbc.query("select value from app_secrets where name = ?", (rs, i) -> rs.getString(1), name)
        .stream()
        .findFirst();
  }

  /**
   * Returns the stored value, creating it with {@code create} the first time. When two servers
   * race, the first insert wins and both read back the same value.
   */
  public String getOrCreate(String name, Supplier<String> create) {
    var existing = get(name);
    if (existing.isPresent()) return existing.get();
    jdbc.update(
        "insert into app_secrets (name, value) values (?, ?) on conflict (name) do nothing", name, create.get());
    return get(name).orElseThrow();
  }
}
