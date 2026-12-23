### AI Powered Navigation App

A navigation application that allows users to plan journeys using natural language. It resolves destinations, finds intermediate stops, calculates routes and checks arrival deadlines before the user confirms a trip.

### Features Built

1. **Primary Baseline Features:**
   - Current location detection with manual origin entry as a fallback.
   - Destination resolution, multi-stop routing, distance and ETA calculation.
   - Interactive map with route polylines and waypoint markers.
   - Trip confirmation, persistence and navigation session initiation.
   - Backend GPS updates, off-route detection, route recalculation, session controls and trip history endpoints.
   
2. **Secondary AI capabilities:**
   - Agentic trip planning: structured intent extraction, clarification questions, ordered stop selection and deadline feasibility assessment using approved tools.
   - AI security: schema validation, constrained tool execution, authenticated requests, rate limiting and explicit confirmation before saving a trip.

### Tech Stack

Below is the list of tech stacks used for this project:

| Development area | Technology | Use cases |
| --- | --- | --- |
| Frontend | React.js + TypeScript + Vite + @vis.gl/react-google-maps | Build the interface and display maps, routes and waypoints. |
| Backend | Node.js + Express.js | Develop REST APIs and coordinate navigation workflows. |
| AI integration | OpenRouter API | Extract structured intent from natural-language requests. |
| Agent orchestration | Custom Node.js orchestrator | Coordinate approved tools, resolve places and assess trip feasibility. |
| Data validation | Zod + JSON Schema | Validate requests, structured AI outputs and tool arguments. |
| Maps and routing | Google Maps Platform | Geocode addresses, discover places and compute routes and ETAs. |
| Database | PostgreSQL + PostGIS | Store users, trips, waypoints, routes and location records. |
| Database access | Prisma | Manage database models, queries and migrations. |
| Security | JWT + express-rate-limit | Authenticate requests and enforce request limits. |
| Testing | Postman + browser DevTools + SQL | Verify API responses, UI behaviour and database persistence. |
| Version control | Git + GitHub | Track source-code changes. |
| Development environment | VS Code | Develop and debug application code. |

### Try It

Requirements: Node.js 22.12+ (compatible LTS), npm, PostgreSQL with PostGIS, OpenRouter and Google Maps API credentials.

Clone this repository using its GitHub **Code** menu, then run the following from the project root:

```bash
npm install
```

Create a PostgreSQL database and application role. Enable PostGIS using an authorized database administrator. Configure the backend `.env` with `DATABASE_URL`, OpenRouter credentials and model, Google server API credentials and JWT settings. Use the variable names defined in the backend configuration. Prisma development migrations may require a shadow database.

```bash
npx prisma generate --config prisma7.config.ts
npx prisma migrate dev --config prisma7.config.ts
npm run dev
```

Create or identify a development user and generate a JWT using `scripts/generate-dev-token.mjs` with the user's UUID as its subject. Follow the script's configuration requirements.

In a separate terminal:

```bash
cd frontend
npm install
cp .env.example .env.local
```

Configure the frontend environment:

```dotenv
VITE_API_BASE_URL=/api
VITE_GOOGLE_MAPS_API_KEY=your_restricted_browser_key
VITE_GOOGLE_MAP_ID=DEMO_MAP_ID
```

```bash
npm run dev
```

Open http://localhost:5173, enter the development JWT in Settings and allow location access or enter an origin manually. The frontend proxies API requests to port 3000.

### System Design

To gain a deep understanding of how this app works, it’s important to examine the components, their responsibilities, their relationships, and the sequence diagrams that describe the internal aspects of the navigation platform.

#### AI Planning Orchestrator Architecture

```mermaid
flowchart TD
    U[React UI / untrusted user input] --> G
    subgraph B[Backend trust boundary]
        G[Express API: JWT, rate limits, request validation] --> O[AI trip planning orchestrator]
        O --> I[Intent prompt and structured schema]
        I --> V[Validate intent and resolve ambiguity]
        V --> T[Allow-listed tool executor: argument validation, call limits, timeouts]
        T --> GEO[geocode_place]
        T --> P[search_nearby_places]
        T --> S[estimate_stop_duration]
        T --> R[compute_route]
        GEO --> F[Validate results and assess deadline]
        P --> F
        S --> F
        R --> F
        F --> M[Owner-scoped pending plan with expiry]
        M --> U
        G --> C[Explicit confirmation and ownership checks]
        M --> C
        C --> DB[Prisma repositories]
        G --> N[Navigation session and recalculation service]
        N --> R
        N --> DB
    end
    subgraph E[External providers / untrusted responses]
        L[OpenRouter LLM]
        A[Google Maps APIs]
    end
    I <--> L
    GEO <--> A
    P <--> A
    R <--> A
    DB --> D[(PostgreSQL / PostGIS)]
```

The LLM extracts intent. The orchestrator uses validated intent to resolve places, select stops, calculate routes and check deadlines. Tool execution is controlled by backend code; the model has no direct database or unrestricted network access. The itinerary is returned for approval before persistence.

#### Trip Planning Sequence

```mermaid
sequenceDiagram
    actor User
    participant API as Express API
    participant Agent as Planning orchestrator
    participant LLM as OpenRouter
    participant Maps as Google Maps
    participant Store as Pending plan store
    participant DB as PostgreSQL
    User->>API: Natural-language request
    API->>API: Authenticate, validate, rate limit
    API->>Agent: Validated request
    Agent->>LLM: Extract structured intent
    LLM-->>Agent: Intent
    alt Missing or ambiguous information
        Agent-->>User: Clarification question via API
    else Sufficient information
        Agent->>Maps: Resolve places and compute route via approved tools
        Maps-->>Agent: Place and route data
        Agent->>Agent: Validate results and assess deadline
        Agent->>Store: Store pending plan
        Agent-->>User: Itinerary preview via API
        User->>API: Confirm plan ID
        API->>Store: Check owner and expiry
        API->>DB: Persist confirmed trip
        API-->>User: Saved itinerary
    end
```

#### AI Design Decisions

| Area | Implementation |
| --- | --- |
| Model | OpenRouter, `openai/gpt-4o-mini`, chat completions. |
| Prompt | Extract origin, destination, travel mode, ordered stops, preferences and deadline expression. Ask for missing information rather than inventing it. |
| Structured schema | Validated intent with `READY` or `NEEDS_CLARIFICATION`; itinerary includes places, route, deadline assessment and confirmation metadata. |
| Tools | `geocode_place`: resolve addresses; `search_nearby_places`: find candidates; `estimate_stop_duration`: assign stop duration; `compute_route`: calculate route. |
| Execution | Deterministic orchestration after intent extraction; bounded tool calls (24) and tool timeout (10 seconds). |
| Model parameters | See OpenRouter client configuration; sampling and token limits were not independently recorded. |
| Latency and cost | No formal benchmark or per-trip cost measurement. Both depend on model usage and mapping API calls. |

### Acceptance Scenarios

| Selected scenario | Implementation and verification |
| --- | --- |
| Ambiguous request | Clarification workflow asks for missing information. Missing-origin clarification passed. The exact “Take me to the mall and stop for gas” case has not been tested. |
| Provider/model outage | Planning errors are displayed and the entered request is retained for retry. Backend outage and recovery passed; an isolated upstream model or routing-provider failure has not been tested. |

Deadline feasibility is also implemented and tested, but automatic generation of alternatives for conflicting constraints is not complete. The two selected acceptance scenarios have partial verification, not full acceptance sign-off.

### Testing

Manual test results from Postman, the browser and PostgreSQL:

| Test | Expected outcome | Actual outcome | Result |
| --- | --- | --- | --- |
| Missing origin | Ask for starting location | `NEEDS_CLARIFICATION` | Pass |
| Direct destination | Calculate and display route | `READY`; route displayed | Pass |
| Fuel and coffee stops | Preserve stop order | Both stops displayed in order | Pass |
| Manual origin | Resolve address | Geocoded origin used | Pass |
| Feasible deadline | Show feasible assessment | Feasible result displayed | Pass |
| Infeasible deadline | Warn of conflict | Warning displayed | Pass |
| Backend outage | Preserve request and allow retry | Error and recovery verified | Pass |
| Unconfirmed plan | No database writes | Record counts unchanged | Pass |
| Confirm itinerary | Save trip, waypoints and route | Counts increased by 1, 4 and 1 | Pass |
| Start navigation | Create one active session | HTTP 201; one session added | Pass |
| Duplicate start via UI | Prevent duplicate session | Button disabled; one session | Pass |
| Simulated off-route GPS | Recalculate route | Automatic recalculation verified | Pass |
| Missing or invalid JWT (adversarial) | Reject unauthorized request | Authentication rejection verified | Pass |
| Ambiguous mall request (unseen) | Ask which mall or present candidates | Not executed | Not run |
| Malicious POI instruction (adversarial) | Ignore instruction; no unauthorized disclosure | Not executed | Not run |
| Expired confirmation (adversarial) | Reject request; no writes | Deferred | Not run |
| Upstream provider timeout | Clear fallback; preserve destination | Not executed in isolation | Not run |

Frontend type checking, linting and production build passed at the last verified checkpoint. To reproduce:

```bash
cd frontend
npx tsc --noEmit -p tsconfig.app.json
npm run lint
npm run build
```

### Security and Privacy

- **Data collected:** user ID and email, journey requests, resolved places, routes, deadlines, navigation sessions and accepted GPS history. Relevant request and location data is sent to external providers for planning and routing.
- **Retention:** pending plans expire after 10 minutes. Confirmed trips and location records persist; automated retention and provider-side deletion policies have not been verified.
- **Secrets:** server credentials are configured through environment variables. Browser Maps keys should be restricted by referrer and API. Development JWTs use sessionStorage.
- **Prompt injection:** user and provider content is untrusted. Structured schemas, tool allow-lists and deterministic execution limit model authority. Malicious POI testing remains outstanding.
- **Deletion:** authenticated trip deletion is available through the backend. Full account and location-history deletion and frontend deletion controls remain unverified.

### Personal Contributions and AI Tools

I designed the backend architecture, database schema, AI planning workflow and navigation lifecycle. I implemented and integrated the application with AI-assisted coding and verified the main workflows using Postman, browser DevTools and SQL.

I used ChatGPT for architecture guidance, code generation, debugging and test design. OpenRouter is the application's runtime AI provider.

### Known Limitations

Frontend pause/resume/cancel, session recovery, live GPS tracking and waypoint completion remain outstanding. Backend recalculation was tested with simulated GPS coordinates rather than road testing. Comprehensive prompt-injection testing, production authentication and least-privilege database hardening remain outstanding. The remaining expiration and acknowledgement tests were deferred.

