package com.speechflow.backend.repository;

import com.speechflow.backend.entity.Transcript;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TranscriptRepository extends JpaRepository<Transcript, Long> {

	Page<Transcript> findByTranscriptTextContainingIgnoreCase(String keyword, Pageable pageable);

	Page<Transcript> findByLanguage(String language, Pageable pageable);

	Page<Transcript> findByTranscriptTextContainingIgnoreCaseAndLanguage(
			String keyword,
			String language,
			Pageable pageable);
}
