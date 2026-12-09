package com.speechflow.backend;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.speechflow.backend.controller.TranscriptController;
import com.speechflow.backend.dto.TranscriptPageResponse;
import com.speechflow.backend.dto.TranscriptRequest;
import com.speechflow.backend.dto.TranscriptResponse;
import com.speechflow.backend.service.TranscriptNotFoundException;
import com.speechflow.backend.service.TranscriptService;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(TranscriptController.class)
class BackendApplicationTests {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private TranscriptService transcriptService;

	@Test
	void createsTranscriptAndReturnsCreatedLocation() throws Exception {
		when(transcriptService.createTranscript(any(TranscriptRequest.class)))
			.thenReturn(new TranscriptResponse(
					12L,
					"Meeting notes",
					"en-US",
					45,
					Instant.parse("2026-12-09T00:00:00Z")));

		mockMvc.perform(post("/api/transcripts")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "transcriptText": "Meeting notes",
								  "language": "en-US",
								  "durationSeconds": 45
								}
								"""))
			.andExpect(status().isCreated())
			.andExpect(header().string("Location", "http://localhost/api/transcripts/12"))
			.andExpect(jsonPath("$.id").value(12))
			.andExpect(jsonPath("$.transcriptText").value("Meeting notes"));
	}

	@Test
	void listsTranscripts() throws Exception {
		when(transcriptService.getAllTranscripts(0, 10, "createdAt", "desc"))
			.thenReturn(new TranscriptPageResponse(List.of(new TranscriptResponse(
					12L,
					"Meeting notes",
					"en-US",
					45,
					Instant.parse("2026-12-09T00:00:00Z"))),
					0,
					10,
					1,
					1,
					false,
					false));

		mockMvc.perform(get("/api/transcripts"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.content[0].id").value(12))
			.andExpect(jsonPath("$.content[0].language").value("en-US"))
			.andExpect(jsonPath("$.currentPage").value(0))
			.andExpect(jsonPath("$.pageSize").value(10))
			.andExpect(jsonPath("$.totalRecords").value(1))
			.andExpect(jsonPath("$.totalPages").value(1))
			.andExpect(jsonPath("$.hasNext").value(false))
			.andExpect(jsonPath("$.hasPrevious").value(false));
	}

	@Test
	void acceptsCustomPaginationAndSortingParameters() throws Exception {
		when(transcriptService.getAllTranscripts(2, 25, "language", "asc"))
			.thenReturn(new TranscriptPageResponse(List.of(), 2, 25, 70, 3, false, true));

		mockMvc.perform(get("/api/transcripts")
						.param("page", "2")
						.param("size", "25")
						.param("sortBy", "language")
						.param("direction", "asc"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.currentPage").value(2))
			.andExpect(jsonPath("$.pageSize").value(25))
			.andExpect(jsonPath("$.totalRecords").value(70))
			.andExpect(jsonPath("$.totalPages").value(3))
			.andExpect(jsonPath("$.hasPrevious").value(true));
	}

	@Test
	void keepsTranscriptSearchAvailableWithPagination() throws Exception {
		when(transcriptService.searchTranscripts(
				"meeting",
				"en-US",
				1,
				5,
				"language",
				"asc"))
			.thenReturn(new TranscriptPageResponse(List.of(new TranscriptResponse(
					12L,
					"Project meeting notes",
					"en-US",
					45,
					Instant.parse("2026-12-09T00:00:00Z"))),
					1,
					5,
					6,
					2,
					false,
					true));

		mockMvc.perform(get("/api/transcripts/search")
						.param("keyword", "meeting")
						.param("language", "en-US")
						.param("page", "1")
						.param("size", "5")
						.param("sortBy", "language")
						.param("direction", "asc"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.content[0].transcriptText").value("Project meeting notes"))
			.andExpect(jsonPath("$.currentPage").value(1))
			.andExpect(jsonPath("$.pageSize").value(5));
	}

	@Test
	void allowsRequestsFromTheFrontendOrigin() throws Exception {
		when(transcriptService.getAllTranscripts(0, 10, "createdAt", "desc"))
			.thenReturn(new TranscriptPageResponse(List.of(), 0, 10, 0, 0, false, false));

		mockMvc.perform(get("/api/transcripts").header("Origin", "http://localhost:5173"))
			.andExpect(status().isOk())
			.andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
	}

	@Test
	void updatesTranscript() throws Exception {
		when(transcriptService.updateTranscript(
				eq(12L),
				any(TranscriptRequest.class)))
			.thenReturn(new TranscriptResponse(
					12L,
					"Updated meeting notes",
					"en-US",
					60,
					Instant.parse("2026-12-09T00:00:00Z")));

		mockMvc.perform(put("/api/transcripts/12")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "transcriptText": "Updated meeting notes",
								  "language": "en-US",
								  "durationSeconds": 60
								}
								"""))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.transcriptText").value("Updated meeting notes"))
			.andExpect(jsonPath("$.durationSeconds").value(60));
	}

	@Test
	void deletesTranscript() throws Exception {
		mockMvc.perform(delete("/api/transcripts/12"))
			.andExpect(status().isNoContent());
	}

	@Test
	void rejectsInvalidTranscriptFields() throws Exception {
		mockMvc.perform(post("/api/transcripts")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "transcriptText": " ",
								  "language": "",
								  "durationSeconds": -1
								}
								"""))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.title").value("Validation failed"))
			.andExpect(jsonPath("$.errors.transcriptText").exists())
			.andExpect(jsonPath("$.errors.language").exists())
			.andExpect(jsonPath("$.errors.durationSeconds").exists());
	}

	@Test
	void returnsNotFoundForUnknownTranscript() throws Exception {
		when(transcriptService.getTranscript(42L))
			.thenThrow(new TranscriptNotFoundException(42L));

		mockMvc.perform(get("/api/transcripts/42"))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.detail").value("Transcript not found with id: 42"));
	}
}
