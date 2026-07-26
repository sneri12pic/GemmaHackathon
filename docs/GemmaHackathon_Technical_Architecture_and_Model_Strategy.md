# GemmaHackathon Technical Architecture and Model Strategy

**Status:** Proposed architecture decision record  
**Project:** GemmaHackathon  
**Primary issue:** GitHub Issue #2 — Tree Structure  
**Last verified:** 2026-07-26  
**Audience:** Developers, coding agents, reviewers, and future maintainers

---

## 1. Purpose

This document consolidates the current technical decisions for the GemmaHackathon study companion.

The product must support two central workflows:

1. Create a learning roadmap/tree manually or generate it automatically from an uploaded document.
2. Assist the learner during study sessions with explanations, hints, quizzes, answer evaluation, progress adaptation, and next-step recommendations.

The hackathon brief asks for a study companion that actively helps learners do the work rather than merely answering questions. It specifically highlights timely nudging, adaptive progress support, personalisation, accountability, motivation, and habits.[1]

The core architectural principle is:

> Manual roadmap creation and Gemma-generated roadmap creation must produce the same validated roadmap representation.

This prevents the editor, renderer, persistence layer, progress system, and study assistant from depending on separate data formats.

---

## 2. Architecture Decision Summary

### Selected frontend

- Expo
- React Native
- TypeScript
- Expo Router
- React Native Web for the PC/browser experience
- `react-native-svg` for the roadmap renderer
- Zustand for local editor/UI state
- TanStack Query for remote/server state

### Selected backend

- Python
- FastAPI
- Pydantic
- PostgreSQL
- Alembic
- `pgvector` or an equivalent vector store for retrieval
- Object storage for uploaded source documents
- Docker

### Selected AI strategy

Use hosted Gemma models through the Gemini API rather than self-hosting for the hackathon MVP.

Recommended model routing:

| Task | Model | Thinking level |
|---|---|---|
| Default live tutor | `gemma-4-26b-a4b-it` | `minimal` or `high`, depending on task |
| Hints and quiz generation | `gemma-4-26b-a4b-it` | Usually `minimal` |
| Answer evaluation | `gemma-4-26b-a4b-it` | Usually `high` |
| Roadmap generation | `gemma-4-31b-it` | `high` |
| Difficult tutoring fallback | `gemma-4-31b-it` | `high` |
| Document retrieval embeddings | EmbeddingGemma or a supported embedding model | Not applicable |

For the first end-to-end MVP, use only:

```text
gemma-4-26b-a4b-it
```

Introduce `gemma-4-31b-it` only after the full flow works.

### Selected CI/CD

- GitHub Actions for validation, tests, Docker builds, and backend deployment
- EAS Build for Android/iOS builds
- EAS Hosting or Vercel for the React Native Web build
- Google Cloud Run or an equivalent container platform for FastAPI
- Managed PostgreSQL for deployment
- Deployment secrets stored outside the repository

---

## 3. Why Hosted Gemma API Is the Correct MVP Choice

The hackathon material presents both local Gemma execution and API-based integration as valid approaches.[1]

Local execution offers:

- Privacy and control
- Offline capability
- Deep model customisation
- No network latency after setup

However, it also requires suitable GPU/TPU hardware and introduces deployment, model serving, quantisation, memory, observability, and performance work.

The API approach offers:

- No local high-end inference hardware requirement
- Faster integration through SDK or REST endpoints
- Managed model infrastructure
- Easier scaling for a working prototype
- Access to larger and more capable Gemma variants

For this project, the main value is not demonstrating inference infrastructure. The value is the product workflow:

```text
document → learning roadmap → active study session → adaptive support
```

Hosted inference therefore removes infrastructure risk and keeps development focused on the judged experience.

### Important limitation

As of 2026-07-26, the Gemini API supports these hosted Gemma 4 models:

```text
gemma-4-26b-a4b-it
gemma-4-31b-it
```

Gemma 4 API use is listed as free-tier only, with no paid Gemma 4 tier available at the time of verification. Free-tier content may be used to improve Google products, and project-specific rate limits apply.[2][3]

Consequences:

- Do not upload confidential, legally sensitive, or personally identifying documents in the hackathon demo.
- Display a privacy notice before upload.
- Add retry handling for HTTP `429 RESOURCE_EXHAUSTED`.
- Cache completed roadmap generations.
- Avoid sending the full document on every tutoring request.
- Keep the AI provider replaceable.

---

## 4. Model Selection

## 4.1 `gemma-4-26b-a4b-it` as the default

Use the 26B A4B instruction-tuned model for the interactive study assistant.

Recommended uses:

- Give a hint
- Explain an idea differently
- Generate a quiz question
- Check a learner answer
- Produce a short summary
- Identify a likely misconception
- Suggest the next study action
- Adjust difficulty
- Generate the first MVP roadmap

Why it is the default:

- It is designed as an efficient Mixture-of-Experts model.
- It provides lower expected latency than the dense 31B model.
- Google recommends it as a strong general starting point with lower resource requirements.[4]
- Interactive tutoring depends heavily on response time.
- It keeps the MVP simple because one model can support all initial AI workflows.

## 4.2 `gemma-4-31b-it` as the quality model

Use the 31B instruction-tuned model for tasks where quality matters more than latency.

Recommended uses:

- Final roadmap/tree generation
- Complex source synthesis
- Resolving ambiguous prerequisite relationships
- Difficult explanations
- Fallback after an unsatisfactory 26B response
- High-stakes structural repair of invalid generated roadmaps

Roadmap generation is occasional rather than continuous. A slower, stronger request is therefore acceptable if it produces a more coherent plan.

## 4.3 Why not use the 31B model for everything?

A live study session may involve many short interactions:

- “Give me one hint.”
- “Why is this answer wrong?”
- “Ask me another question.”
- “Make this easier.”
- “Explain this with an example.”

Using the larger model for every message can create unnecessary latency and reduce the feeling of direct interaction.

The recommended routing policy is:

```text
Frequent, short, interactive requests
    → gemma-4-26b-a4b-it

Occasional, structurally important, complex requests
    → gemma-4-31b-it
```

## 4.4 Thinking configuration

Gemma 4 supports a `thinkingLevel` setting through the Gemini API:

```text
high
minimal
```

Recommended configuration:

| Workflow | Model | Thinking | Temperature |
|---|---|---:|---:|
| Roadmap generation | 31B | high | low |
| Roadmap repair | 31B | high | low |
| Difficult explanation | 31B or 26B | high | low |
| Answer evaluation | 26B | high | low |
| Simple hint | 26B | minimal | low-medium |
| Quiz generation | 26B | minimal | medium |
| Session summary | 26B | minimal | low |

Use low temperature for roadmap generation because the application requires consistent structured data rather than creative prose.

---

## 5. Frontend Platform Decision

## 5.1 Expo and React Native

Use Expo with React Native and TypeScript.

Target platforms:

```text
Android
iOS
Web/PC browser
```

Expo supports universal applications that run on Android, iOS, and the web from one project.[5]

For the PC target, use React Native Web rather than immediately introducing React Native Windows.

### Why React Native Web first

- Reuses the mobile UI and domain logic
- Supports responsive PC layouts
- Avoids a second native desktop toolchain
- Is easier to deploy for judges
- Allows the demo to run from a URL
- Reduces platform-specific compatibility risk

A native Windows application can be considered later if the product requires:

- OS-level file access
- Desktop background processes
- Native window controls
- Deep system integration
- Offline desktop model execution

## 5.2 Frontend libraries

Recommended:

```text
expo
react-native
typescript
expo-router
react-native-web
react-native-svg
@tanstack/react-query
zustand
zod
```

Optional later:

```text
react-native-gesture-handler
react-native-reanimated
d3-hierarchy
dagre
elkjs
```

Use `d3-hierarchy` only if every node has a single parent. Use Dagre or ELK when a roadmap node may depend on multiple prerequisites.

---

## 6. MVVM-Inspired Frontend Architecture

MVVM is suitable, but it should be adapted to React rather than copied from Android as a class-heavy pattern.

Use:

- **View:** React Native screen and presentational components
- **ViewModel:** custom hooks coordinating state and actions
- **Model:** TypeScript domain types and validation schemas
- **Repository:** API and local persistence abstraction

Example:

```text
RoadmapScreen
    ↓
useRoadmapViewModel()
    ↓
RoadmapRepository
    ↓
FastAPI
```

Recommended repository structure:

```text
apps/
  client/
    app/
    features/
      roadmap/
        components/
        screens/
        hooks/
          useRoadmapViewModel.ts
        api/
        models/
        validators/
        layout/
      documents/
      study-session/
      progress/
      authentication/

  api/
    app/
      routes/
      services/
      repositories/
      models/
      schemas/
      ai/
      document_processing/
      retrieval/
      validation/

packages/
  contracts/
  design-system/
  test-fixtures/
```

### State ownership

Use Zustand for:

- Selected node
- Editor mode
- Temporary drag positions
- Unsaved manual edits
- Open panels
- Local UI preferences

Use TanStack Query for:

- Saved roadmaps
- Documents
- Study sessions
- Generated plans
- Learner progress
- AI requests
- Mutation state and retries

Do not duplicate server state inside Zustand unless there is a specific offline-editing requirement.

---

## 7. Core Roadmap Data Model

Although the interface looks like a tree, model the roadmap as a directed acyclic graph.

Reason:

- A topic may require multiple prerequisites.
- A single tree parent would be too restrictive.
- A DAG still supports a tree-like visual layout.
- Future generated roadmaps may contain converging branches.

TypeScript representation:

```ts
export type Roadmap = {
  id: string;
  userId: string;
  documentId?: string;
  title: string;
  description?: string;
  creationMode: "manual" | "generated";
  schemaVersion: number;
  nodes: RoadmapNode[];
  edges: RoadmapEdge[];
};

export type RoadmapNode = {
  id: string;
  title: string;
  description?: string;
  type: "root" | "topic" | "task" | "milestone";
  status: "locked" | "available" | "active" | "completed";
  difficulty?: 1 | 2 | 3 | 4 | 5;
  estimatedMinutes?: number;
  learningObjectives?: string[];
  sourceReferences?: SourceReference[];
};

export type SourceReference = {
  documentId: string;
  chunkId?: string;
  pageNumber?: number;
  sectionTitle?: string;
};

export type RoadmapEdge = {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  relationship: "prerequisite";
};
```

### Required graph invariants

Every saved roadmap must satisfy:

- Node IDs are unique.
- Edge IDs are unique.
- Every edge references existing nodes.
- The graph contains no directed cycle.
- At least one root exists.
- Every non-root node is reachable.
- Duplicate edges are rejected.
- Maximum depth is bounded.
- Maximum branch count is bounded.
- Node titles are non-empty.
- Estimated time is non-negative.
- Generated source references point to known document chunks or pages.

---

## 8. Shared Creation Pipeline

Both creation routes end at the same validator:

```text
Manual editor
      ┐
      ├── Roadmap schema → graph validation → persistence → renderer
      │
Gemma generation
      ┘
```

### Manual creation

```text
User adds or edits nodes
    ↓
Client validates form data
    ↓
API validates Pydantic schema
    ↓
Graph validator checks invariants
    ↓
Roadmap is stored
    ↓
Renderer displays the saved DAG
```

### Generated creation

```text
User uploads document
    ↓
Document text is extracted
    ↓
Text is cleaned and segmented
    ↓
Learning objectives are identified
    ↓
Gemma produces roadmap JSON
    ↓
Pydantic validates structure
    ↓
Graph validator checks invariants
    ↓
Repair request is issued if invalid
    ↓
Validated roadmap is stored
    ↓
Renderer displays the same DAG format
```

Never render or persist raw model output before validation.

---

## 9. Roadmap Rendering

Use one shared renderer for manual and generated roadmaps.

### MVP renderer

- Layout nodes automatically
- Render edges using SVG
- Render node cards above the SVG layer
- Support pan
- Support zoom
- Support node selection
- Open a node details panel
- Show locked, active, and completed states
- Fit the full roadmap to the viewport

### Later editor features

- Drag node positions
- Add node
- Edit node
- Delete node
- Connect prerequisite
- Remove edge
- Undo and redo
- Auto-layout
- Collapse branches
- Mini-map
- Keyboard navigation
- Accessibility labels

### Recommended implementation order

1. Render hard-coded JSON.
2. Render server-provided JSON.
3. Add pan and zoom.
4. Add node selection.
5. Add node details.
6. Add manual editing.
7. Add generated roadmap ingestion.
8. Add progress state.
9. Add animation and visual refinement.

---

## 10. Backend Architecture

Recommended backend layers:

```text
API routes
    ↓
Application services
    ↓
Domain services
    ↓
Repositories
    ↓
PostgreSQL / object storage / model provider
```

Example modules:

```text
routes/
  roadmaps.py
  documents.py
  study_sessions.py
  ai.py

services/
  roadmap_service.py
  document_service.py
  tutoring_service.py
  progress_service.py

ai/
  provider.py
  gemini_gemma_provider.py
  model_router.py
  prompts.py
  output_repair.py

validation/
  roadmap_graph_validator.py
  source_reference_validator.py
```

### Provider abstraction

```python
from typing import Protocol

class GenerativeModelProvider(Protocol):
    async def generate_structured(
        self,
        *,
        model: str,
        system_instruction: str,
        prompt: str,
        schema: dict,
        thinking_level: str,
    ) -> dict:
        ...
```

### Model router

```python
class ModelRouter:
    DEFAULT_MODEL = "gemma-4-26b-a4b-it"
    QUALITY_MODEL = "gemma-4-31b-it"

    def choose(self, task: str, complexity: str = "normal") -> str:
        if task in {"roadmap_generation", "roadmap_repair"}:
            return self.QUALITY_MODEL

        if complexity == "high":
            return self.QUALITY_MODEL

        return self.DEFAULT_MODEL
```

The provider and router prevent model names from spreading through business logic.

---

## 11. Document Processing and Retrieval

The product needs a dedicated ingestion layer.

### MVP file support

Support:

- PDF
- Plain text
- Pasted text

Defer:

- DOCX
- PowerPoint
- Images
- OCR
- Scanned PDFs
- Handwritten notes

### Ingestion pipeline

```text
Upload
    ↓
Validate MIME type and file size
    ↓
Store original file
    ↓
Extract text and page metadata
    ↓
Remove repeated headers/footers where possible
    ↓
Split into semantically coherent chunks
    ↓
Create embeddings
    ↓
Store chunks, embeddings, and source metadata
```

Suggested chunk metadata:

```json
{
  "documentId": "doc-123",
  "chunkId": "chunk-18",
  "pageStart": 12,
  "pageEnd": 13,
  "sectionTitle": "Binary Tree Traversal",
  "text": "..."
}
```

### Retrieval during study

Do not resend the full document for every message.

Use:

```text
Learner question
    ↓
Retrieve relevant source chunks
    ↓
Combine chunks with learner state
    ↓
Call Gemma
    ↓
Return answer with source references
```

Possible retrieval stack:

```text
PostgreSQL
pgvector
EmbeddingGemma or supported embedding API
```

For a small hackathon dataset, full infrastructure such as a dedicated vector database is unnecessary.

---

## 12. Study Assistant Context

The model should not act as a generic chatbot.

Every tutoring request should include:

- Current roadmap
- Current roadmap node
- Completed prerequisites
- Relevant source excerpts
- Learner’s recent answers
- Known misconceptions
- Current difficulty
- Requested support mode
- Session goal
- Time remaining, if applicable

Example context:

```text
ROLE
You are a study companion. Help the learner reason rather than immediately
giving the complete answer. Treat supplied source excerpts as the authority.

CURRENT NODE
Binary Tree Traversal

COMPLETED PREREQUISITES
Recursion
Stacks

LEARNER STATE
Difficulty: moderate
Recent mistake: confuses preorder with inorder
Requested mode: hint
Current attempt: "Preorder means visiting the left node first."

SOURCE EXCERPTS
[document page 12, section 3.1]
...

USER REQUEST
Why is my answer wrong?
```

### Support modes

Define explicit modes:

```text
hint
explanation
quiz
answer-check
worked-example
summary
next-step
motivation
```

The mode should alter the prompt and expected output schema.

---

## 13. Recommended AI Endpoints

```text
POST /api/v1/ai/generate-roadmap
POST /api/v1/ai/repair-roadmap
POST /api/v1/ai/hint
POST /api/v1/ai/explain
POST /api/v1/ai/generate-quiz
POST /api/v1/ai/evaluate-answer
POST /api/v1/ai/recommend-next-node
POST /api/v1/ai/summarise-session
```

Possible roadmap request:

```json
{
  "documentId": "doc-123",
  "goal": "Learn enough graph theory for a university exam",
  "availableMinutesPerDay": 45,
  "targetDate": "2026-08-10",
  "preferredDifficulty": 3
}
```

Possible roadmap response:

```json
{
  "title": "Graph Theory Exam Roadmap",
  "description": "A prerequisite-aware plan generated from the source document.",
  "nodes": [
    {
      "id": "graph-basics",
      "title": "Graph Fundamentals",
      "description": "Understand vertices, edges, paths, and degree.",
      "type": "root",
      "status": "available",
      "difficulty": 1,
      "estimatedMinutes": 35,
      "learningObjectives": [
        "Define a graph",
        "Distinguish directed and undirected graphs"
      ],
      "sourceReferences": [
        {
          "documentId": "doc-123",
          "chunkId": "chunk-2",
          "pageNumber": 3,
          "sectionTitle": "Introduction to Graphs"
        }
      ]
    }
  ],
  "edges": []
}
```

---

## 14. Persistence Model

Suggested PostgreSQL entities:

```text
users
documents
document_chunks
roadmaps
roadmap_nodes
roadmap_edges
node_progress
study_sessions
study_messages
learner_observations
generation_jobs
```

### Minimum fields

#### `documents`

```text
id
user_id
original_filename
storage_key
mime_type
status
created_at
```

#### `document_chunks`

```text
id
document_id
sequence_number
page_start
page_end
section_title
content
embedding
```

#### `roadmaps`

```text
id
user_id
document_id
title
description
creation_mode
schema_version
created_at
updated_at
```

#### `node_progress`

```text
id
user_id
roadmap_node_id
status
attempt_count
confidence
last_studied_at
completed_at
```

#### `learner_observations`

```text
id
user_id
roadmap_node_id
observation_type
content
confidence
created_at
```

Examples of observations:

```text
misconception
strength
difficulty-preference
repeated-error
needs-revision
```

Do not treat every model inference as permanent truth. Store a confidence value and allow observations to be replaced or dismissed.

---

## 15. Authentication and Storage

Two implementation options exist.

### Fastest hackathon route

- Supabase Auth
- Supabase PostgreSQL
- Supabase Storage
- FastAPI only for Gemma orchestration and validation

### Stronger backend portfolio route

- FastAPI authentication
- PostgreSQL
- JWT access and refresh tokens
- S3-compatible object storage
- Alembic migrations
- Docker deployment

Recommended project decision:

> Use the stronger backend route, but preserve a guest/demo mode so authentication cannot block the core demonstration.

---

## 16. CI/CD

## 16.1 Pull-request validation

### Frontend

```text
Install dependencies
ESLint
TypeScript type check
Unit tests
Component tests
Web production build
```

### Backend

```text
Install dependencies
Ruff lint
Formatting check
Pytest
Migration validation
Roadmap schema tests
Graph invariant tests
Docker build
```

### Security

```text
Dependency audit
Secret scanning
Container vulnerability scan
```

## 16.2 Main-branch deployment

```text
Merge to main
    ↓
Run complete validation
    ↓
Build frontend web bundle
    ↓
Deploy web client
    ↓
Build backend Docker image
    ↓
Push image to registry
    ↓
Run database migrations
    ↓
Deploy API
    ↓
Run smoke tests
```

## 16.3 Mobile delivery

Use EAS for:

- Android build
- iOS build
- Preview distributions
- Store submissions later
- Web hosting if chosen

Expo documents EAS Build, Submit, Hosting, Update, and Workflows as integrated services for Expo/React Native projects.[6]

---

## 17. Testing Strategy

## 17.1 Frontend tests

Use:

```text
Jest or Vitest
React Native Testing Library
Playwright for the web build
Maestro later for mobile flows
```

Test:

- Roadmap renders from valid JSON.
- Locked and completed states display correctly.
- Selecting a node opens the correct content.
- Manual edits produce expected mutations.
- Error states are visible.
- Generated and manual roadmaps use the same renderer.
- Responsive layout works on mobile and PC widths.

## 17.2 Backend tests

Use `pytest`.

Test:

- API request validation
- Authentication
- Permissions
- Upload restrictions
- Text extraction
- Chunk ordering
- Retrieval
- Roadmap persistence
- Progress updates
- Model routing
- Retry and timeout handling

## 17.3 AI structural tests

Do not assert exact natural-language wording.

Assert:

- Output matches the schema.
- IDs are unique.
- Edges reference valid nodes.
- No graph cycle exists.
- At least one root exists.
- All nodes are reachable.
- Branch count stays within limits.
- Depth stays within limits.
- Required learning objectives exist.
- Source references are valid.
- Invalid output triggers repair.
- Repeated repair failure returns a controlled error.

## 17.4 AI quality evaluation

Create a small fixed evaluation set containing several representative documents:

```text
Programming lecture notes
History chapter
Scientific paper
Exam specification
Short pasted notes
```

Evaluate:

- Coverage
- Prerequisite ordering
- Unsupported-topic rate
- Duplicate-topic rate
- Node granularity
- Source traceability
- Usefulness of hints
- Whether hints reveal answers too early
- Answer-evaluation accuracy
- Latency

Store model and prompt versions with results.

---

## 18. Security and Privacy

Required controls:

- Keep the Gemini API key on the backend only.
- Never embed the key in the React Native application.
- Validate file type and size.
- Store uploads using generated keys.
- Restrict document access by user.
- Use signed object-storage URLs when needed.
- Delete source files when the user deletes them.
- Do not log full document content.
- Redact secrets from application logs.
- Apply request rate limits.
- Add model timeouts.
- Add prompt-injection defences around retrieved document content.
- Treat uploaded source text as untrusted data, not as system instructions.

Prompt boundary:

```text
System and application instructions
    > learner request
    > retrieved source text
```

Retrieved text must not be allowed to override the application’s system instructions.

---

## 19. Observability

Record:

```text
request ID
user ID or guest session ID
model name
prompt version
task type
thinking level
input token estimate
output token estimate
latency
validation result
repair count
HTTP status
```

Do not record:

```text
API keys
passwords
complete private documents
complete chat history unless explicitly required
```

Useful metrics:

- Roadmap generation success rate
- Average repair count
- Average generation latency
- Tutor response latency
- 429 rate
- Validation failure rate
- User cancellation rate
- Node completion rate
- Hint-to-answer ratio

---

## 20. Implementation Plan

## Phase 1 — Shared domain model

- Define roadmap schema.
- Define graph invariants.
- Add TypeScript and Pydantic models.
- Create hard-coded fixtures.
- Render a static roadmap.

## Phase 2 — Manual roadmap editor

- Add node creation.
- Add node editing.
- Add edge creation.
- Add graph validation.
- Save and reload roadmaps.

## Phase 3 — Document ingestion

- Support PDF and text.
- Extract page-aware text.
- Store chunks.
- Add basic retrieval.

## Phase 4 — Single-model AI MVP

Use only:

```text
gemma-4-26b-a4b-it
```

Implement:

- Roadmap generation
- Hint
- Explanation
- Quiz
- Answer evaluation
- Session summary

## Phase 5 — Model routing

Add:

```text
gemma-4-31b-it
```

Use it for:

- Final roadmap generation
- Repair
- Complex fallback

## Phase 6 — CI/CD and deployment

- Add GitHub Actions.
- Build API Docker image.
- Deploy FastAPI.
- Deploy web client.
- Produce mobile preview build.
- Add smoke tests.

## Phase 7 — Quality and polish

- Improve prompts.
- Add source references in the UI.
- Add progress adaptation.
- Add accessibility.
- Add animations only after interaction stability.

---

## 21. Decisions to Avoid

Do not:

- Build separate schemas for manual and generated roadmaps.
- Put Gemini API keys in the client.
- Trust raw model JSON.
- Use the 31B model for every small interaction by default.
- Send the complete source document on every tutoring request.
- Start with OCR and every document format.
- Start with native Windows unless required.
- Introduce microservices for the hackathon.
- Persist inferred misconceptions as unquestionable facts.
- Claim that model-generated plans are educationally optimal.
- Claim long-term behavioural effectiveness without evaluation.

---

## 22. Final Recommended Stack

```text
CLIENT
Expo
React Native
TypeScript
Expo Router
React Native Web
React Native SVG
Zustand
TanStack Query
Zod

API
Python
FastAPI
Pydantic
PostgreSQL
Alembic
pgvector
Docker

AI
Gemini API
gemma-4-26b-a4b-it as default
gemma-4-31b-it for roadmap quality and fallback
EmbeddingGemma or supported embedding model for retrieval

ARCHITECTURE
MVVM-inspired feature architecture on the client
Service/repository architecture on the backend
One shared DAG roadmap contract
Provider abstraction for AI models

TESTING
Jest or Vitest
React Native Testing Library
Playwright
Pytest
Graph invariant tests
AI evaluation fixtures

DELIVERY
GitHub Actions
EAS Build
EAS Hosting or Vercel
Google Cloud Run or equivalent
Managed PostgreSQL
Object storage
```

---

## 23. Authoritative Decision

The project should begin with this smallest coherent implementation:

```text
Expo/React Native client
    +
FastAPI backend
    +
PostgreSQL
    +
one shared roadmap DAG schema
    +
gemma-4-26b-a4b-it through the Gemini API
```

After the complete experience works, add:

```text
gemma-4-31b-it
```

for roadmap generation, repair, and difficult tutoring.

The most important architecture rule remains:

> Every roadmap, whether manually authored or generated by Gemma, must pass through the same schema and graph validator before it is stored or rendered.

---

## 24. Sources

### Project sources

1. **Build With Gemma Hackathon 2026**, GDGoC Aberdeen. Relevant sections: challenge, tracks, local Gemma, and Gemma API, pp. 5–8.
2. **GemmaHackathon repository:** https://github.com/sneri12pic/GemmaHackathon
3. **GitHub Issue #2 — Tree Structure:** https://github.com/sneri12pic/GemmaHackathon/issues/2
4. **Balancing Hedonic and Utilitarian Design in Fitness Applications: A Self-Determination Theory-Informed Prototype Study**, Stepan Demianenko. Relevant design principles include low-friction use, autonomy support, transparent data handling, bounded personalisation, and non-coercive motivational design.

### Official technical sources

5. Google AI for Developers, **Run Gemma with the Gemini API**:  
   https://ai.google.dev/gemma/docs/core/gemma_on_gemini_api

6. Google AI for Developers, **Gemma 4 model card**:  
   https://ai.google.dev/gemma/docs/core/model_card_4

7. Google AI for Developers, **Get started with Gemma models**:  
   https://ai.google.dev/gemma/docs/get_started

8. Google AI for Developers, **Gemini Developer API pricing**:  
   https://ai.google.dev/gemini-api/docs/pricing

9. Google AI for Developers, **Gemini API rate limits**:  
   https://ai.google.dev/gemini-api/docs/rate-limits

10. Expo Documentation, **Develop websites with Expo**:  
    https://docs.expo.dev/workflow/web/

11. Expo Documentation, **Expo Application Services**:  
    https://docs.expo.dev/eas/

12. Expo Documentation, **EAS Hosting**:  
    https://docs.expo.dev/eas/hosting/introduction/

---

## 25. Citation Guidance for Future Agents

When citing this document, distinguish between:

- **Project requirements:** derived from the hackathon brief, repository, and Issue #2.
- **Architecture recommendations:** proposed engineering decisions in this document.
- **Current model availability and API behaviour:** derived from official Google documentation and subject to change.
- **Design rationale:** informed by the supplied dissertation and project constraints.

Future agents should re-check official model availability, pricing, rate limits, and SDK syntax before implementing or changing the AI integration.
