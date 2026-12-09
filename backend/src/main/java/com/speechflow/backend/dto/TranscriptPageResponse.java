package com.speechflow.backend.dto;

import com.speechflow.backend.entity.Transcript;
import java.util.List;
import org.springframework.data.domain.Page;

public record TranscriptPageResponse(
		List<TranscriptResponse> content,
		int currentPage,
		int pageSize,
		long totalRecords,
		int totalPages,
		boolean hasNext,
		boolean hasPrevious) {

	public static TranscriptPageResponse from(Page<Transcript> page) {
		Page<TranscriptResponse> responses = page.map(TranscriptResponse::from);
		return new TranscriptPageResponse(
				responses.getContent(),
				responses.getNumber(),
				responses.getSize(),
				responses.getTotalElements(),
				responses.getTotalPages(),
				responses.hasNext(),
				responses.hasPrevious());
	}
}
