package com.mangalorehomes.propertyweb.savedsearch;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "saved_searches")
public class SavedSearchEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  public Long id;

  @Column(name = "user_id", nullable = false)
  public Long userId;

  @Column(nullable = false, length = 120)
  public String name;

  /** Listing filters as a URL query string, e.g. purpose=buy&locality=kadri&maxPrice=6000000. */
  @Column(nullable = false, length = 1000)
  public String query;

  @Column(nullable = false)
  public boolean alerts = true;

  @Column(name = "last_checked_at", nullable = false)
  public Instant lastCheckedAt = Instant.now();

  @Column(name = "created_at", nullable = false)
  public Instant createdAt = Instant.now();
}
