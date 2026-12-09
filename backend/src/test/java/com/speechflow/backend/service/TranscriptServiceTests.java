package com.speechflow.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import com.speechflow.backend.entity.Transcript;
import com.speechflow.backend.repository.TranscriptRepository;
import java.util.List;
import org.junit.jupiter.api.Test;

class TranscriptServiceTests {

	private final TranscriptRepository transcriptRepository = mock(TranscriptRepository.class);
	private final TranscriptService transcriptService = new TranscriptService(transcriptRepository);

	@Test
	void searchesTranscriptTextUsingCaseInsensitivePartialMatch() {
		Transcript transcript = new Transcript("Project meeting notes", "en-US", 45);
		when(transcriptRepository.findByTranscriptTextContainingIgnoreCase("meeting"))
			.thenReturn(List.of(transcript));

		var results = transcriptService.searchTranscripts(" meeting ", null);

		assertEquals(1, results.size());
		assertEquals("Project meeting notes", results.get(0).transcriptText());
		verify(transcriptRepository).findByTranscriptTextContainingIgnoreCase("meeting");
		verifyNoMoreInteractions(transcriptRepository);
	}

	@Test
	void searchesByExactLanguage() {
		Transcript transcript = new Transcript("Meeting notes", "en-US", 45);
		when(transcriptRepository.findByLanguage("en-US")).thenReturn(List.of(transcript));

		var results = transcriptService.searchTranscripts(null, "en-US");

		assertEquals(1, results.size());
		assertEquals("en-US", results.get(0).language());
		verify(transcriptRepository).findByLanguage("en-US");
		verifyNoMoreInteractions(transcriptRepository);
	}

	@Test
	void appliesKeywordAndLanguageFiltersTogether() {
		Transcript transcript = new Transcript("Project meeting notes", "en-US", 45);
		when(transcriptRepository.findByTranscriptTextContainingIgnoreCaseAndLanguage(
				"meeting",
				"en-US"))
			.thenReturn(List.of(transcript));

		var results = transcriptService.searchTranscripts("meeting", "en-US");

		assertEquals(1, results.size());
		assertEquals("Project meeting notes", results.get(0).transcriptText());
		assertEquals("en-US", results.get(0).language());
		verify(transcriptRepository)
			.findByTranscriptTextContainingIgnoreCaseAndLanguage("meeting", "en-US");
		verifyNoMoreInteractions(transcriptRepository);
	}

	@Test
	void returnsAnEmptyListWhenNoTranscriptsMatch() {
		when(transcriptRepository.findByLanguage("fr-FR")).thenReturn(List.of());

		var results = transcriptService.searchTranscripts(null, "fr-FR");

		assertTrue(results.isEmpty());
		verify(transcriptRepository).findByLanguage("fr-FR");
		verifyNoMoreInteractions(transcriptRepository);
	}

	@Test
	void returnsAllTranscriptsWhenBothFiltersAreBlank() {
		when(transcriptRepository.findAll()).thenReturn(List.of());

		var results = transcriptService.searchTranscripts("  ", "");

		assertTrue(results.isEmpty());
		verify(transcriptRepository).findAll();
		verifyNoMoreInteractions(transcriptRepository);
	}
}
