package com.speechflow.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record TranscriptRequest(
		@NotBlank(message = "Transcript text is required") String transcriptText,
		@NotBlank(message = "Language is required")
		@Size(max = 50, message = "Language must be 50 characters or fewer") String language,
		@NotNull(message = "Duration is required")
		@PositiveOrZero(message = "Duration must be zero or greater") Integer durationSeconds) {
}
