package com.speechflow.backend.service;

import com.speechflow.backend.dto.TranscriptPageResponse;
import com.speechflow.backend.dto.TranscriptRequest;
import com.speechflow.backend.dto.TranscriptResponse;
import com.speechflow.backend.entity.Transcript;
import com.speechflow.backend.repository.TranscriptRepository;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class TranscriptService {

	private static final Set<String> SORTABLE_FIELDS = Set.of(
			"id",
			"transcriptText",
			"language",
			"durationSeconds",
			"createdAt");

	private final TranscriptRepository transcriptRepository;

	public TranscriptService(TranscriptRepository transcriptRepository) {
		this.transcriptRepository = transcriptRepository;
	}

	public TranscriptPageResponse getAllTranscripts(
			int page,
			int size,
			String sortBy,
			String direction) {
		Page<Transcript> transcripts = transcriptRepository.findAll(
				createPageable(page, size, sortBy, direction));
		return TranscriptPageResponse.from(transcripts);
	}

	public TranscriptPageResponse searchTranscripts(
			String keyword,
			String language,
			int page,
			int size,
			String sortBy,
			String direction) {
		Pageable pageable = createPageable(page, size, sortBy, direction);
		String normalizedKeyword = normalizeKeyword(keyword);
		String normalizedLanguage = normalizeLanguage(language);
		Page<Transcript> transcripts;

		if (normalizedKeyword != null && normalizedLanguage != null) {
			transcripts = transcriptRepository.findByTranscriptTextContainingIgnoreCaseAndLanguage(
					normalizedKeyword,
					normalizedLanguage,
					pageable);
		} else if (normalizedKeyword != null) {
			transcripts = transcriptRepository.findByTranscriptTextContainingIgnoreCase(
					normalizedKeyword,
					pageable);
		} else if (normalizedLanguage != null) {
			transcripts = transcriptRepository.findByLanguage(normalizedLanguage, pageable);
		} else {
			transcripts = transcriptRepository.findAll(pageable);
		}

		return TranscriptPageResponse.from(transcripts);
	}

	public TranscriptResponse getTranscript(Long id) {
		return TranscriptResponse.from(findTranscript(id));
	}

	@Transactional
	public TranscriptResponse createTranscript(TranscriptRequest request) {
		Transcript transcript = new Transcript(
				request.transcriptText(),
				request.language(),
				request.durationSeconds());
		return TranscriptResponse.from(transcriptRepository.save(transcript));
	}

	@Transactional
	public TranscriptResponse updateTranscript(Long id, TranscriptRequest request) {
		Transcript transcript = findTranscript(id);
		transcript.setTranscriptText(request.transcriptText());
		transcript.setLanguage(request.language());
		transcript.setDurationSeconds(request.durationSeconds());
		return TranscriptResponse.from(transcriptRepository.save(transcript));
	}

	@Transactional
	public void deleteTranscript(Long id) {
		Transcript transcript = findTranscript(id);
		transcriptRepository.delete(transcript);
	}

	private Transcript findTranscript(Long id) {
		return transcriptRepository.findById(id)
			.orElseThrow(() -> new TranscriptNotFoundException(id));
	}

	private Pageable createPageable(int page, int size, String sortBy, String direction) {
		if (page < 0) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "page must be zero or greater");
		}
		if (size <= 0) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "size must be greater than zero");
		}
		if (sortBy == null || !SORTABLE_FIELDS.contains(sortBy)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "sortBy is not a supported transcript field");
		}

		String normalizedDirection = direction == null ? "" : direction.trim();
		Sort.Direction sortDirection;
		if ("asc".equalsIgnoreCase(normalizedDirection)) {
			sortDirection = Sort.Direction.ASC;
		} else if ("desc".equalsIgnoreCase(normalizedDirection)) {
			sortDirection = Sort.Direction.DESC;
		} else {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "direction must be asc or desc");
		}

		return PageRequest.of(page, size, Sort.by(sortDirection, sortBy));
	}

	private String normalizeKeyword(String keyword) {
		return keyword == null || keyword.isBlank() ? null : keyword.trim();
	}

	private String normalizeLanguage(String language) {
		return language == null || language.isBlank() ? null : language;
	}
}
