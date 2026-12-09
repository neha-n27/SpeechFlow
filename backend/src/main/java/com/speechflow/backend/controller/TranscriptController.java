package com.speechflow.backend.controller;

import com.speechflow.backend.dto.TranscriptPageResponse;
import com.speechflow.backend.dto.TranscriptRequest;
import com.speechflow.backend.dto.TranscriptResponse;
import com.speechflow.backend.service.TranscriptService;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/transcripts")
@CrossOrigin(origins = "http://localhost:5173")
public class TranscriptController {

	private final TranscriptService transcriptService;

	public TranscriptController(TranscriptService transcriptService) {
		this.transcriptService = transcriptService;
	}

	@PostMapping
	public ResponseEntity<TranscriptResponse> createTranscript(
			@Valid @RequestBody TranscriptRequest request) {
		TranscriptResponse created = transcriptService.createTranscript(request);
		URI location = ServletUriComponentsBuilder.fromCurrentRequest()
			.path("/{id}")
			.buildAndExpand(created.id())
			.toUri();
		return ResponseEntity.created(location).body(created);
	}

	@GetMapping
	public TranscriptPageResponse getAllTranscripts(
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "10") int size,
			@RequestParam(defaultValue = "createdAt") String sortBy,
			@RequestParam(defaultValue = "desc") String direction) {
		return transcriptService.getAllTranscripts(page, size, sortBy, direction);
	}

	@GetMapping("/search")
	public TranscriptPageResponse searchTranscripts(
			@RequestParam(required = false) String keyword,
			@RequestParam(required = false) String language,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "10") int size,
			@RequestParam(defaultValue = "createdAt") String sortBy,
			@RequestParam(defaultValue = "desc") String direction) {
		return transcriptService.searchTranscripts(
				keyword,
				language,
				page,
				size,
				sortBy,
				direction);
	}

	@GetMapping("/{id}")
	public TranscriptResponse getTranscript(@PathVariable Long id) {
		return transcriptService.getTranscript(id);
	}

	@PutMapping("/{id}")
	public TranscriptResponse updateTranscript(
			@PathVariable Long id,
			@Valid @RequestBody TranscriptRequest request) {
		return transcriptService.updateTranscript(id, request);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> deleteTranscript(@PathVariable Long id) {
		transcriptService.deleteTranscript(id);
		return ResponseEntity.noContent().build();
	}
}
