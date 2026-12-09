package com.speechflow.backend.service;

import com.speechflow.backend.dto.TranscriptRequest;
import com.speechflow.backend.dto.TranscriptResponse;
import com.speechflow.backend.entity.Transcript;
import com.speechflow.backend.repository.TranscriptRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class TranscriptService {

	private final TranscriptRepository transcriptRepository;

	public TranscriptService(TranscriptRepository transcriptRepository) {
		this.transcriptRepository = transcriptRepository;
	}

	public List<TranscriptResponse> getAllTranscripts() {
		return transcriptRepository.findAll()
			.stream()
			.map(TranscriptResponse::from)
			.toList();
	}

	public List<TranscriptResponse> searchTranscripts(String keyword, String language) {
		String normalizedKeyword = normalizeKeyword(keyword);
		String normalizedLanguage = normalizeLanguage(language);
		List<Transcript> matches;

		if (normalizedKeyword != null && normalizedLanguage != null) {
			matches = transcriptRepository.findByTranscriptTextContainingIgnoreCaseAndLanguage(
					normalizedKeyword,
					normalizedLanguage);
		} else if (normalizedKeyword != null) {
			matches = transcriptRepository.findByTranscriptTextContainingIgnoreCase(normalizedKeyword);
		} else if (normalizedLanguage != null) {
			matches = transcriptRepository.findByLanguage(normalizedLanguage);
		} else {
			matches = transcriptRepository.findAll();
		}

		return matches.stream()
			.map(TranscriptResponse::from)
			.toList();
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

	private String normalizeKeyword(String keyword) {
		return keyword == null || keyword.isBlank() ? null : keyword.trim();
	}

	private String normalizeLanguage(String language) {
		return language == null || language.isBlank() ? null : language;
	}
}
