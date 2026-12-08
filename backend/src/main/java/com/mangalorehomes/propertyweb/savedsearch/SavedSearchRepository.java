package com.mangalorehomes.propertyweb.savedsearch;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SavedSearchRepository extends JpaRepository<SavedSearchEntity, Long> {
  List<SavedSearchEntity> findByUserIdOrderByCreatedAtDesc(Long userId);

  Optional<SavedSearchEntity> findByIdAndUserId(Long id, Long userId);

  long countByUserId(Long userId);

  List<SavedSearchEntity> findByAlertsTrue();
}
