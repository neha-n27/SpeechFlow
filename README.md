# SpeechFlow

SpeechFlow is a web application for organizing speech-related work. The current version provides a React dashboard, browser-based microphone recording for local playback and download, and a REST API that stores and manages transcript text in MySQL.

> **Current scope:** SpeechFlow does not yet convert speech to text. Recording captures audio in the browser only; it does not generate a transcript or send the audio to the backend.

## Problem Statement and Objectives

Conversations, interviews, and meetings can be difficult to review and organize. SpeechFlow is a college project that establishes a foundation for a speech-to-text workflow while providing a usable interface and persistent transcript management.

Project objectives:

- Provide a dashboard and history view for saved transcript records.
- Allow users to record microphone audio and play it back or download it locally.
- Provide a validated REST API for creating, reading, updating, and deleting transcript records.
- Persist transcript data in a MySQL database.
- Keep the codebase structured into a React frontend and a Java/Spring Boot backend.

## Key Implemented Features

- **Transcript history:** Loads saved transcripts from the backend, supports refresh, and displays the text preview, creation time, duration, and language.
- **Search and dashboard summaries:** Searches the displayed transcript records and calculates counts, word totals, and duration-based summaries from stored data.
- **Transcript deletion in the interface:** A saved transcript can be removed from the history view.
- **Transcript CRUD API:** The backend exposes create, read, update, and delete operations for transcript records. The frontend service module also has API functions for these operations; the current visible interface does not provide a transcript text editor or a create form.
- **MySQL persistence:** Transcript records are saved through Spring Data JPA.
- **Local microphone recording:** The browser can request microphone access, record, pause, resume, and stop. Once stopped, the audio can be played in the browser or downloaded. The recorded audio is not uploaded or persisted by the backend.
- **Language preference selector:** The interface offers English (US), English (UK), Spanish, French, German, and Japanese as selectable preferences. This selection does not enable speech recognition, and it is saved only for the current browser session.

## Technology Stack

| Area | Technologies |
| --- | --- |
| Frontend | React, JavaScript, Vite, lucide-react |
| Backend | Java 21, Spring Boot, Spring Web MVC, Spring Data JPA, Jakarta Bean Validation |
| Database | MySQL 8, MySQL Connector/J |
| Build and tests | npm, Maven Wrapper, JUnit, Spring MVC Test |

## System Architecture

```mermaid
flowchart LR
    User[User]
    Browser[React frontend<br/>Vite :5173]
    API[Spring Boot REST API<br/>:8081]
    Service[Transcript service]
    Repository[Spring Data JPA repository]
    Database[(MySQL 8<br/>speechflow_db)]
    LocalAudio[Browser-local audio<br/>playback and download]

    User --> Browser
    Browser -->|HTTP JSON: /api/transcripts| API
    API --> Service
    Service --> Repository
    Repository --> Database
    Browser -->|Microphone capture; not sent to API| LocalAudio
```

The browser communicates with the backend for transcript records. Microphone recording is a separate, browser-local workflow. No speech-recognition service currently connects the audio capture to the transcript API.

## Project Folder Structure

```text
SpeechFlow/
├── backend/
│   ├── .mvn/wrapper/                  # Maven Wrapper configuration
│   ├── mvnw.cmd                       # Windows Maven Wrapper
│   ├── pom.xml                        # Backend dependencies and build
│   └── src/
│       ├── main/java/com/speechflow/backend/
│       │   ├── controller/            # REST endpoints and API errors
│       │   ├── dto/                   # Request and response records
│       │   ├── entity/                # JPA entities
│       │   ├── repository/            # Spring Data repositories
│       │   └── service/               # Transcript operations
│       ├── main/resources/
│       │   └── application.properties # Server and database configuration
│       └── test/                      # Backend MVC tests
├── frontend/
│   ├── src/
│   │   ├── services/                  # Transcript API client
│   │   ├── App.jsx                    # Main pages and recording interface
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   └── README.md                      # Frontend template README (unchanged)
├── .github/
├── .gitignore
└── README.md                          # Project documentation
```

## Prerequisites

- Windows 10 or later.
- Java Development Kit (JDK) 21.
- Node.js and npm versions compatible with the installed Vite 8 release.
- MySQL Server 8, running locally and reachable on port `3306`.
- A MySQL account with permission to create/use the `speechflow_db` database.
- A modern browser with microphone support. Microphone access may require `localhost` or a secure context.

The backend includes a Maven Wrapper, so a separate Maven installation is not required.

## Installation and Setup (Windows)

Open PowerShell in the repository root (`D:\SpeechFlow`) and install the frontend dependencies:

```powershell
cd frontend
npm ci
cd ..
```

Create the database. Start the MySQL command-line client with an account that can create databases:

```powershell
mysql -u root -p
```

At the MySQL prompt:

```sql
CREATE DATABASE IF NOT EXISTS speechflow_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
EXIT;
```

The JDBC URL also enables database creation if it does not already exist. Creating it explicitly makes the setup step visible and lets you verify that MySQL is ready.

## MySQL Database Configuration

The backend configuration in `backend/src/main/resources/application.properties` uses:

- Database: `speechflow_db`
- Host and port: `localhost:3306`
- MySQL username: `root`
- Password: the `DB_PASSWORD` environment variable

Set `DB_PASSWORD` in the same PowerShell terminal from which you start the backend. Replace the placeholder with your own local MySQL password; do not commit it to source control:

```powershell
$env:DB_PASSWORD = "<your-local-mysql-password>"
```

For example, if MySQL uses a different username, update the datasource username in `application.properties` to match that local account. The application uses Hibernate's `update` mode to keep the schema aligned with its JPA entities during development.

## Running the Application

Run the backend and frontend in **separate PowerShell terminals**.

### Terminal 1: Backend

From the repository root:

```powershell
cd backend
$env:DB_PASSWORD = "<your-local-mysql-password>"
.\mvnw.cmd spring-boot:run
```

The backend listens at `http://localhost:8081`.

### Terminal 2: Frontend

From the repository root:

```powershell
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The frontend's transcript API client is configured to call `http://localhost:8081/api/transcripts`.

## REST API

Base URL: `http://localhost:8081/api/transcripts`

### Transcript request fields

| Field | Type | Validation |
| --- | --- | --- |
| `transcriptText` | String | Required and must not be blank |
| `language` | String | Required, must not be blank, maximum 50 characters |
| `durationSeconds` | Integer | Required and must be zero or greater |

### Endpoints

| Method | Path | Description | Success response |
| --- | --- | --- | --- |
| `POST` | `/api/transcripts` | Create a transcript | `201 Created`, transcript JSON, and a `Location` header |
| `GET` | `/api/transcripts` | List transcripts | `200 OK`, JSON array |
| `GET` | `/api/transcripts/{id}` | Get one transcript | `200 OK`, transcript JSON |
| `PUT` | `/api/transcripts/{id}` | Replace the editable transcript fields | `200 OK`, updated transcript JSON |
| `DELETE` | `/api/transcripts/{id}` | Delete a transcript | `204 No Content` |

### Examples

Create a transcript:

```powershell
$body = @{
    transcriptText = "Project meeting notes"
    language = "English (US)"
    durationSeconds = 120
} | ConvertTo-Json

Invoke-RestMethod `
    -Method Post `
    -Uri "http://localhost:8081/api/transcripts" `
    -ContentType "application/json" `
    -Body $body
```

The returned JSON has this shape:

```json
{
  "id": 1,
  "transcriptText": "Project meeting notes",
  "language": "English (US)",
  "durationSeconds": 120,
  "createdAt": "2026-12-09T12:00:00Z"
}
```

List records:

```powershell
Invoke-RestMethod -Method Get -Uri "http://localhost:8081/api/transcripts"
```

Retrieve, update, and delete a record:

```powershell
$id = 1
$itemUri = "http://localhost:8081/api/transcripts/$id"

Invoke-RestMethod -Method Get -Uri $itemUri

$updatedBody = @{
    transcriptText = "Updated project meeting notes"
    language = "English (US)"
    durationSeconds = 150
} | ConvertTo-Json

Invoke-RestMethod `
    -Method Put `
    -Uri $itemUri `
    -ContentType "application/json" `
    -Body $updatedBody

Invoke-WebRequest -Method Delete -Uri $itemUri
```

Invalid request fields return `400 Bad Request` with a validation problem response. Requests for an unknown transcript ID return `404 Not Found`.

## Database Entity

The JPA `Transcript` entity is stored in the `transcripts` table:

| Column | Type/behavior | Description |
| --- | --- | --- |
| `id` | Auto-incrementing `BIGINT`, primary key | Unique transcript identifier |
| `transcript_text` | `LONGTEXT`, not null | Stored transcript content |
| `language` | `VARCHAR(50)`, not null | Language label supplied with the transcript |
| `duration_seconds` | Integer, not null | Duration associated with the transcript |
| `created_at` | Timestamp/instant, not null, immutable after insert | Set automatically when the entity is first persisted |

The schema is managed by JPA/Hibernate in development. Audio recordings are not represented in this entity and are not saved to MySQL.

## Current Limitations and Planned Features

### Current limitations

- Speech recognition is not implemented. Recording does not produce transcript text.
- Language selection is a preference only; it does not activate multilingual recognition.
- Microphone audio is kept in browser memory for playback/download and is not uploaded to the backend or stored after the browser session.
- The audio upload control is a non-functional preview and does not accept or process files.
- The current visible interface lists and deletes transcript records; it has no transcript text editor or form for creating/updating records. Those operations are available through the REST API.
- Language preferences are session-only. Authentication, persistent user accounts, and multi-user workspaces are not implemented.
- The backend currently allows cross-origin requests from `http://localhost:5173`, matching the local development frontend.

### Planned / not implemented

The interface marks speaker identification and some help/account features as coming soon. The following are future work rather than current capabilities:

- Speech-to-text integration and multilingual recognition.
- Connecting recorded or uploaded audio to transcription and transcript persistence.
- An in-app transcript editor and create/update workflow.
- Audio file upload and management.
- Speaker identification.
- Persistent user settings and authenticated accounts/workspaces.

## Testing

Run backend tests from the repository root:

```powershell
cd backend
.\mvnw.cmd test
```

The backend tests exercise the REST controller for transcript creation, listing, updating, deletion, CORS, invalid input, and missing records. The controller tests use a mocked service and do not require a live MySQL database.

Run frontend linting and create a production build:

```powershell
cd frontend
npm run lint
npm run build
```

There is currently no frontend automated test script configured in `frontend/package.json`.

## Future Enhancements

Potential enhancements, subject to project scope and implementation, include integrating a speech-recognition service, persisting audio with appropriate storage controls, adding an in-app transcript editor, supporting speaker labels, and introducing authenticated user workspaces with saved preferences. These are not available in the current version.

## Contributors

Contributor names were not available in the repository materials inspected for this README. Add verified contributor names and, if required for submission, their project roles here.
