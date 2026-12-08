package com.mangalorehomes.propertyweb.sales;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EnquiryActivityRepository extends JpaRepository<EnquiryActivityEntity, Long> {
  List<EnquiryActivityEntity> findByEnquiryIdOrderByCreatedAtDesc(Long enquiryId);
}
