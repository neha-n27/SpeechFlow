package com.speechflow.backend.dto;

import com.speechflow.backend.entity.Transcript;
import java.time.Instant;

public record TranscriptResponse(
		Long id,
		String transcriptText,
		String language,
		Integer durationSeconds,
		Instant createdAt) {

	public static TranscriptResponse from(Transcript transcript) {
		return new TranscriptResponse(
				transcript.getId(),
				transcript.getTranscriptText(),
				transcript.getLanguage(),
				transcript.getDurationSeconds(),
				transcript.getCreatedAt());
	}
}
