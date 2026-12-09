package com.speechflow.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.speechflow.backend.dto.TranscriptPageResponse;
import com.speechflow.backend.entity.Transcript;
import com.speechflow.backend.repository.TranscriptRepository;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class TranscriptServiceTests {

	private final TranscriptRepository transcriptRepository = mock(TranscriptRepository.class);
	private final TranscriptService transcriptService = new TranscriptService(transcriptRepository);

	@Test
	void appliesAscendingSortAndRequestedPageToRepository() {
		Pageable pageable = capturePageable(2, 25, "language", "asc");

		assertEquals(2, pageable.getPageNumber());
		assertEquals(25, pageable.getPageSize());
		assertEquals(Sort.Direction.ASC, pageable.getSort().getOrderFor("language").getDirection());
	}

	@Test
	void appliesDescendingSortToRepository() {
		Pageable pageable = capturePageable(0, 10, "createdAt", "desc");

		assertEquals(Sort.Direction.DESC, pageable.getSort().getOrderFor("createdAt").getDirection());
	}

	@Test
	void returnsPaginationMetadataForEmptyPage() {
		when(transcriptRepository.findAll(any(Pageable.class))).thenAnswer(invocation -> {
			Pageable pageable = invocation.getArgument(0);
			return new PageImpl<Transcript>(List.of(), pageable, 0);
		});

		TranscriptPageResponse result = transcriptService.getAllTranscripts(
				3,
				10,
				"createdAt",
				"desc");

		assertTrue(result.content().isEmpty());
		assertEquals(3, result.currentPage());
		assertEquals(10, result.pageSize());
		assertEquals(0, result.totalRecords());
		assertEquals(0, result.totalPages());
		assertFalse(result.hasNext());
		assertTrue(result.hasPrevious());
	}

	@Test
	void rejectsNegativePageNumbers() {
		assertBadRequest(() -> transcriptService.getAllTranscripts(-1, 10, "createdAt", "desc"));
	}

	@Test
	void rejectsZeroOrNegativePageSizes() {
		assertBadRequest(() -> transcriptService.getAllTranscripts(0, 0, "createdAt", "desc"));
		assertBadRequest(() -> transcriptService.getAllTranscripts(0, -1, "createdAt", "desc"));
	}

	@Test
	void rejectsUnsupportedSortFields() {
		assertBadRequest(() -> transcriptService.getAllTranscripts(0, 10, "created_at", "desc"));
		assertBadRequest(() -> transcriptService.getAllTranscripts(0, 10, "id; drop table transcripts", "desc"));
	}

	@Test
	void rejectsUnsupportedSortDirections() {
		assertBadRequest(() -> transcriptService.getAllTranscripts(0, 10, "createdAt", "sideways"));
	}

	@Test
	void keepsCombinedTranscriptSearchPaginated() {
		when(transcriptRepository.findByTranscriptTextContainingIgnoreCaseAndLanguage(
				eq("meeting"),
				eq("en-US"),
				any(Pageable.class)))
			.thenAnswer(invocation -> {
				Pageable pageable = invocation.getArgument(2);
				return new PageImpl<>(
						List.of(new Transcript("Project meeting notes", "en-US", 45)),
						pageable,
						1);
			});

		TranscriptPageResponse result = transcriptService.searchTranscripts(
				" meeting ",
				"en-US",
				0,
				10,
				"createdAt",
				"desc");

		assertEquals(1, result.totalRecords());
		assertEquals("Project meeting notes", result.content().get(0).transcriptText());
	}

	@Test
	void searchesByKeywordWithoutLanguage() {
		when(transcriptRepository.findByTranscriptTextContainingIgnoreCase(
				eq("meeting"),
				any(Pageable.class)))
			.thenAnswer(invocation -> {
				Pageable pageable = invocation.getArgument(1);
				return new PageImpl<>(
						List.of(new Transcript("Project meeting notes", "en-US", 45)),
						pageable,
						1);
			});

		TranscriptPageResponse result = transcriptService.searchTranscripts(
				"meeting",
				null,
				0,
				10,
				"createdAt",
				"desc");

		assertEquals(1, result.totalRecords());
		assertEquals("Project meeting notes", result.content().get(0).transcriptText());
	}

	@Test
	void searchesByLanguageWithoutKeyword() {
		when(transcriptRepository.findByLanguage(eq("en-US"), any(Pageable.class)))
			.thenAnswer(invocation -> {
				Pageable pageable = invocation.getArgument(1);
				return new PageImpl<>(
						List.of(new Transcript("Meeting notes", "en-US", 45)),
						pageable,
						1);
			});

		TranscriptPageResponse result = transcriptService.searchTranscripts(
				null,
				"en-US",
				0,
				10,
				"createdAt",
				"desc");

		assertEquals(1, result.totalRecords());
		assertEquals("en-US", result.content().get(0).language());
	}

	@Test
	void treatsBlankSearchFiltersAsAbsent() {
		when(transcriptRepository.findAll(any(Pageable.class))).thenAnswer(invocation -> {
			Pageable pageable = invocation.getArgument(0);
			return new PageImpl<Transcript>(List.of(), pageable, 0);
		});

		TranscriptPageResponse result = transcriptService.searchTranscripts(
				"  ",
				"",
				0,
				10,
				"createdAt",
				"desc");

		assertTrue(result.content().isEmpty());
		verify(transcriptRepository).findAll(any(Pageable.class));
	}

	private Pageable capturePageable(int page, int size, String sortBy, String direction) {
		when(transcriptRepository.findAll(any(Pageable.class))).thenAnswer(invocation -> {
			Pageable pageable = invocation.getArgument(0);
			return new PageImpl<Transcript>(List.of(), pageable, 51);
		});
		transcriptService.getAllTranscripts(page, size, sortBy, direction);

		ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
		verify(transcriptRepository).findAll(pageableCaptor.capture());
		return pageableCaptor.getValue();
	}

	private void assertBadRequest(Runnable action) {
		ResponseStatusException exception = assertThrows(ResponseStatusException.class, action::run);
		assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
	}
}
