package com.speechflow.backend.repository;

import com.speechflow.backend.entity.Transcript;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TranscriptRepository extends JpaRepository<Transcript, Long> {

	List<Transcript> findByTranscriptTextContainingIgnoreCase(String keyword);

	List<Transcript> findByLanguage(String language);

	List<Transcript> findByTranscriptTextContainingIgnoreCaseAndLanguage(
			String keyword,
			String language);
}
