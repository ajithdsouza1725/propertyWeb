package com.mangalorehomes.propertyweb.sales;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/** One entry in a lead's history: a call, WhatsApp, note, stage move or assignment. */
@Entity
@Table(name = "enquiry_activities")
public class EnquiryActivityEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  public Long id;

  @Column(name = "enquiry_id", nullable = false)
  public Long enquiryId;

  @Column(name = "user_id")
  public Long userId;

  @Column(nullable = false, length = 20)
  public String kind;

  public String body;

  @Column(name = "created_at", nullable = false)
  public Instant createdAt = Instant.now();
}
