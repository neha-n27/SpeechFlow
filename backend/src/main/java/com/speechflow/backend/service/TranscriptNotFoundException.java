package com.speechflow.backend.service;

public class TranscriptNotFoundException extends RuntimeException {

	public TranscriptNotFoundException(Long id) {
		super("Transcript not found with id: " + id);
	}
}
