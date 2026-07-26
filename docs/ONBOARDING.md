# Onboarding: local setup and REST contract

Issue #3 is an end-to-end onboarding flow. A learner creates a resumable session, chooses one source and at least one learning preference, then starts an idempotent asynchronous roadmap generation. The completed response is the same canonical roadmap DAG used by the rest of the application.

## Run locally

Prerequisites:

- Python 3.12 or newer
- Node.js 20 or newer with Corepack

Start the API in one PowerShell terminal:

```powershell
cd apps/api
py -3.12 -m venv .venv
& .\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -e ".[dev]"
$env:GENERATION_MODE = "local"
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

`GENERATION_MODE=local` selects the deterministic provider, so a Gemini key is not required for a complete local demonstration. Local documents, onboarding sessions, generation jobs, and roadmaps survive API restarts in SQLite.

Start the Expo web client from the repository root in a second PowerShell terminal:

```powershell
corepack pnpm install
$env:EXPO_PUBLIC_API_BASE_URL = "http://127.0.0.1:8000/api/v1"
corepack pnpm dev:web
```

Open the URL printed by Expo. The REST API is available at `http://127.0.0.1:8000/api/v1`, its interactive OpenAPI documentation is at `http://127.0.0.1:8000/docs`, and `GET /api/v1/health` returns `{"status":"ok"}`.

The client persists its in-progress draft through AsyncStorage under `gemma-onboarding-draft-v1`. `EXPO_PUBLIC_API_BASE_URL` is safe to expose because it is only the public API origin. Never put `GEMINI_API_KEY` in an `EXPO_PUBLIC_` variable.

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | `http://127.0.0.1:8000/api/v1` | Client REST base URL |
| `DATABASE_PATH` | `data/gemma.db` | Durable local SQLite database |
| `UPLOAD_DIRECTORY` | `data/uploads` | Generated-key source storage |
| `MAX_UPLOAD_BYTES` | `52428800` | Maximum source size in bytes (50 MiB) |
| `CORS_ORIGINS` | Expo localhost origins | Comma-separated allowed web origins |
| `GENERATION_MODE` | `auto` | `local` forces deterministic generation; `auto` uses hosted Gemma when a key exists |
| `GEMINI_API_KEY` | unset | Backend-only Gemini API credential |
| `GEMMA_MODEL` | `gemma-4-26b-a4b-it` | Hosted generation model override |
| `MODEL_DEFAULT` | unset | Backward-compatible model default used only when `GEMMA_MODEL` is unset |

## REST workflow

All routes below are relative to `/api/v1`. JSON request and response keys use `snake_case`, except the roadmap itself, which intentionally uses the canonical TypeScript contract's `camelCase` fields.

### 1. Upload a document or video

`POST /documents` accepts a multipart field named `file` and returns `201 Created` with a `Location` header pointing to the new resource.

Supported extension and media-type pairs are:

- `.pdf` / `application/pdf`
- `.txt` / `text/plain`
- `.md` / `text/markdown` or `text/plain`
- `.mp4` / `video/mp4`
- `.webm` / `video/webm`
- `.mov` / `video/quicktime`

```powershell
curl.exe -i -X POST http://127.0.0.1:8000/api/v1/documents `
  -H "Accept: application/json" `
  -F "file=@C:\path\to\notes.pdf;type=application/pdf"
```

```json
{
  "id": "59ef0ccb-d13e-49f5-a806-f16dfbdc24c2",
  "file_name": "notes.pdf",
  "media_type": "application/pdf",
  "byte_size": 18421,
  "ingestion_status": "ready",
  "created_at": "2026-07-26T15:30:00Z"
}
```

The server derives a generated storage key and uses the supplied filename only as display metadata. Use `GET /documents/{document_id}` to retrieve the same metadata and ingestion state. Unknown IDs return `404 DOCUMENT_NOT_FOUND`.

### 2. Create or resume a session

`POST /onboarding-sessions` returns `201 Created` and a session `Location` header.

```json
{ "display_name": "Ari" }
```

```json
{
  "id": "8f1db8b0-9217-42d2-8240-25c875129a4f",
  "display_name": "Ari",
  "source": null,
  "preferences": null,
  "status": "draft",
  "generation_id": null,
  "created_at": "2026-07-26T15:31:00Z",
  "updated_at": "2026-07-26T15:31:00Z"
}
```

Use `GET /onboarding-sessions/{session_id}` to resume that server-side state. Session status is one of `draft`, `ready`, `generating`, `completed`, or `failed`.

### 3. Set exactly one source

Send one discriminated source to `PUT /onboarding-sessions/{session_id}/source`. The response is the updated session.

Topic:

```json
{ "source": { "kind": "topic", "topic": "Graph theory" } }
```

Pasted notes (20–50,000 characters):

```json
{
  "source": {
    "kind": "notes",
    "text": "A graph contains vertices joined by directed or undirected edges."
  }
}
```

Uploaded PDF, text, or Markdown resource:

```json
{
  "source": {
    "kind": "document",
    "document_id": "59ef0ccb-d13e-49f5-a806-f16dfbdc24c2"
  }
}
```

Video URL:

```json
{
  "source": {
    "kind": "video",
    "video_url": "https://example.com/lesson"
  }
}
```

Uploaded video:

```json
{
  "source": {
    "kind": "video",
    "document_id": "55a0bfca-bcce-4855-87b5-aa1dcd924b1e"
  }
}
```

A video source must contain exactly one of `video_url` or `document_id`. Uploaded references are checked for existence and a matching document/video media type.

### 4. Set learning preferences

`PUT /onboarding-sessions/{session_id}/preferences` accepts one or more unique styles and difficulty 1–5:

```json
{
  "preferences": {
    "styles": ["analogies", "practice"],
    "difficulty": 3
  }
}
```

Supported styles are `analogies`, `examples`, `practice`, and `concise`. Once both source and preferences exist, the returned session status is `ready`.

### 5. Generate and poll

`POST /onboarding-sessions/{session_id}/roadmap-generations` returns `202 Accepted` and a generation `Location` header. Repeating it for the same session returns the same job rather than creating a duplicate. An incomplete session returns `409 ONBOARDING_INCOMPLETE`.

```json
{
  "id": "6f7c92d5-59ad-4a80-a35f-f79028f18550",
  "session_id": "8f1db8b0-9217-42d2-8240-25c875129a4f",
  "status": "queued",
  "roadmap_id": null,
  "error_code": null,
  "created_at": "2026-07-26T15:33:00Z",
  "updated_at": "2026-07-26T15:33:00Z"
}
```

Poll `GET /roadmap-generations/{generation_id}` while status is `queued` or `processing`. A successful job becomes:

```json
{
  "id": "6f7c92d5-59ad-4a80-a35f-f79028f18550",
  "session_id": "8f1db8b0-9217-42d2-8240-25c875129a4f",
  "status": "completed",
  "roadmap_id": "37af3231-ad00-4e3e-9681-fb8eea3c87cf",
  "error_code": null,
  "created_at": "2026-07-26T15:33:00Z",
  "updated_at": "2026-07-26T15:33:01Z"
}
```

Failed jobs use status `failed` and a stable `error_code`, such as `INVALID_ROADMAP` or `GENERATION_FAILED`.

### 6. Retrieve the canonical roadmap

Use `GET /roadmaps/{roadmap_id}` only after generation completes. A representative response is:

```json
{
  "id": "37af3231-ad00-4e3e-9681-fb8eea3c87cf",
  "userId": "8f1db8b0-9217-42d2-8240-25c875129a4f",
  "title": "Graph theory roadmap",
  "description": "A prerequisite-aware learning plan.",
  "creationMode": "generated",
  "schemaVersion": 1,
  "nodes": [
    {
      "id": "foundation",
      "title": "Graph theory: Foundations",
      "type": "root",
      "status": "available",
      "difficulty": 2,
      "estimatedMinutes": 25,
      "learningObjectives": ["Explain the core ideas in your own words"]
    },
    {
      "id": "core-concepts",
      "title": "Core concepts",
      "type": "topic",
      "status": "locked",
      "difficulty": 3,
      "estimatedMinutes": 35
    }
  ],
  "edges": [
    {
      "id": "foundation-to-core",
      "sourceNodeId": "foundation",
      "targetNodeId": "core-concepts",
      "relationship": "prerequisite"
    }
  ]
}
```

The API validates schema and graph invariants before persistence. The client must also parse this response with `roadmapSchema` and require `validateRoadmapGraph(roadmap)` to return no issues before rendering it.

## Error contract

Application and request-validation failures use one stable envelope:

```json
{
  "error": {
    "code": "ONBOARDING_INCOMPLETE",
    "message": "A source and at least one learning preference are required before generating a roadmap.",
    "details": null
  }
}
```

Important status/code combinations include:

| HTTP | Code | Meaning |
|---:|---|---|
| 404 | `DOCUMENT_NOT_FOUND` | Uploaded resource does not exist |
| 404 | `ONBOARDING_SESSION_NOT_FOUND` | Session does not exist |
| 404 | `GENERATION_NOT_FOUND` | Generation job does not exist |
| 404 | `ROADMAP_NOT_FOUND` | Roadmap does not exist |
| 409 | `ONBOARDING_INCOMPLETE` | Source or preferences are missing |
| 409 | `SESSION_ALREADY_SUBMITTED` | A submitted session is immutable |
| 413 | `FILE_TOO_LARGE` | Upload exceeds `MAX_UPLOAD_BYTES` |
| 415 | `UNSUPPORTED_FILE_TYPE` | Extension and MIME pair is unsupported |
| 422 | `VALIDATION_ERROR` | JSON or form input failed validation |
| 422 | `FILE_NAME_REQUIRED` | Multipart upload has no filename |
| 422 | `EMPTY_FILE` | Uploaded source has no content |
| 422 | `SOURCE_TYPE_MISMATCH` | Uploaded media does not match source kind |

## Validation commands

From the repository root:

```powershell
corepack pnpm typecheck
corepack pnpm lint
corepack pnpm test
corepack pnpm build:web
```

From `apps/api` with the virtual environment active:

```powershell
python -m pytest
python -m ruff check .
python -m ruff format --check .
```

The shared contract suite can be run independently with `corepack pnpm test:contracts`.
