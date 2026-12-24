### AI Powered Navigation App

A navigation application that allows users to plan journeys using natural language. It resolves destinations, finds intermediate stops, calculates routes and checks arrival deadlines before the user confirms a trip.

### Features Built

1. **Primary Baseline Features:**
   - Current location detection with manual origin entry as a fallback.
   - Destination resolution, multi-stop routing, distance and ETA calculation.
   - Interactive map with route polylines and waypoint markers.
   - Trip confirmation, persistence and navigation session initiation.
   - Backend GPS updates, off-route detection, route recalculation, session controls and trip history endpoints.
   - Trip history and management with saved route visualization, detailed itineraries, trip statistics and secure trip deletion.
   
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

Follow the steps below to configure and run the application locally.

#### 1. Prerequisites

Ensure the following tools and services are installed or configured before running the application:

- [Node.js](https://nodejs.org/en/download) — Version 22.12+ or a compatible LTS version.
- [npm](https://www.npmjs.com/) — Package manager included with Node.js.
- [Git](https://git-scm.com/downloads) — Version control and repository cloning.
- [PostgreSQL](https://www.postgresql.org/download/) — Application database.
- [PostGIS](https://postgis.net/install/) — PostgreSQL extension for geographical data.
- [OpenRouter](https://openrouter.ai/keys) — API credentials for LLM integration.
- [Google Cloud Console](https://console.cloud.google.com/) — API credentials for Google Maps services.

Enable the following Google Maps APIs in your Google Cloud project:

- [Maps JavaScript API](https://developers.google.com/maps/documentation/javascript)
- [Geocoding API](https://developers.google.com/maps/documentation/geocoding)
- [Places API](https://developers.google.com/maps/documentation/places/web-service)
- [Routes API](https://developers.google.com/maps/documentation/routes)

Configure separate API keys for backend and frontend usage with appropriate restrictions.

#### 2. Clone the Repository

Copy the repository URL from the GitHub **Code** menu and run:

```bash
git clone <repository-url>
cd ai-powered-navigation-app
```

Install the backend dependencies:

```bash
npm install
```

#### 3. Configure the Database

Start PostgreSQL and connect using an authorized database administrator:

```bash
psql -U postgres
```

Create an application role and database:

```sql
CREATE ROLE navigation_user
WITH LOGIN PASSWORD 'your_password';

CREATE DATABASE navigation_app
OWNER navigation_user;
```

Connect to the newly created database:

```sql
\c navigation_app
```

Enable the PostGIS extension:

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

Verify that PostGIS is installed:

```sql
SELECT PostGIS_Version();
```

Exit PostgreSQL:

```sql
\q
```

#### 4. Configure the Backend Environment

Create a `.env` file in the project root:

```bash
touch .env
```

Configure the database connection and JWT settings:

```dotenv
DATABASE_URL="postgresql://navigation_user:your_password@localhost:5432/navigation_app"

JWT_SECRET=your_development_secret
JWT_ISSUER=ai-powered-navigation-app
JWT_AUDIENCE=ai-powered-navigation-app
```

Generate a secure JWT secret using:

```bash
openssl rand -hex 32
```

Add your OpenRouter API key, supported model identifier and Google Maps server API credentials using the environment variable names defined in the backend configuration.

**Note:** Do not commit API credentials, database passwords or JWT secrets to GitHub.

#### 5. Generate the Prisma Client and Run Database Migrations

From the project root, generate the Prisma client:

```bash
npx prisma generate --config prisma7.config.ts
```

Apply the existing database migrations:

```bash
npx prisma migrate deploy --config prisma7.config.ts
```

Validate the Prisma schema:

```bash
npx prisma validate --config prisma7.config.ts
```

For schema development, use:

```bash
npx prisma migrate dev --config prisma7.config.ts
```

Prisma development migrations may require a shadow database and additional database permissions.

#### 6. Create a Development User

Launch Prisma Studio from the project root:

```bash
npx prisma studio --config prisma7.config.ts
```

Open the URL displayed in the terminal.

1. Navigate to the `User` table.
2. Create a user with a valid email address.
3. Save the record and copy the generated user UUID.

Alternatively, retrieve existing user IDs using the database test script:

```bash
npx tsx src/database/test-database.ts
```

Stop Prisma Studio using `Ctrl + C` when finished.

#### 7. Generate a Development Bearer Token

From the project root, generate a JWT using the UUID obtained in the previous step:

```bash
node --env-file=.env scripts/generate-dev-token.mjs YOUR_USER_UUID
```

Replace `YOUR_USER_UUID` with the actual user UUID.

The script generates a development JWT using the configured JWT secret, issuer, audience and user UUID as the token subject.

Copy the generated token. It will be required to authenticate frontend requests and test protected backend endpoints.

#### 8. Start the Backend Server

From the project root, run:

```bash
npm run dev
```

The backend should be available at:

[http://localhost:3000](http://localhost:3000)

Keep this terminal running.

#### 9. Configure the Frontend

Open a separate terminal and navigate to the frontend directory from the project root:

```bash
cd frontend
npm install
```

Create the frontend environment file:

```bash
cp .env.example .env.local
```

Configure `.env.local` with the following values:

```dotenv
VITE_API_BASE_URL=/api
VITE_GOOGLE_MAPS_API_KEY=your_restricted_browser_key
VITE_GOOGLE_MAP_ID=DEMO_MAP_ID
```

Replace the Google Maps API key with your browser API key.

You can use `DEMO_MAP_ID` for development or create a custom map ID through the [Google Cloud Console](https://console.cloud.google.com/).

The frontend uses a Vite proxy to forward API requests to the backend server running on port `3000`.

#### 10. Start the Frontend Server

From the frontend directory, run:

```bash
npm run dev
```

Open the application in your browser:

[http://localhost:5173](http://localhost:5173)

#### 11. Authenticate and Test the Application

1. Navigate to **Settings**.
2. Paste the development JWT generated in Step 7.
3. Click **Test Connection** to verify backend connectivity and authentication.
4. Return to the **Navigation** page.
5. Allow location access or manually enter a starting location.
6. Enter a natural-language trip request.
7. Review and confirm the proposed trip.
8. Start, pause, resume or cancel a navigation session.
9. Navigate to **Trip History** to view saved trips, routes and itineraries or delete eligible trips.

**Example trip request:**

> Take me from Southgate Centre, Edmonton, to West Edmonton Mall by car.

**Example multi-stop trip request:**

> Take me to West Edmonton Mall, stop for fuel and find a quiet coffee shop with accessible parking along the way. I would like to arrive before 4:30 PM.

#### 12. Verify the Application Build

Run the backend TypeScript verification from the project root:

```bash
npx tsc --noEmit
```

Run the frontend verification commands:

```bash
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

### System Design

The following diagrams illustrate the architecture of the AI trip-planning orchestrator and the sequence of interactions between application components during trip planning. They highlight component responsibilities, data flow, AI tool execution, security controls and error recovery.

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

**How it works:** The LLM interprets the user's request, while the orchestrator validates the extracted intent, resolves locations, selects intermediate stops, calculates routes and checks arrival deadlines. All tool executions are controlled by the backend, preventing the LLM from directly accessing the database or making unrestricted network requests. The proposed itinerary is presented to the user for confirmation before being saved to the database.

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

The following acceptance scenarios demonstrate the application's AI clarification, constraint reasoning, failure recovery and security capabilities.

| Selected scenario | Implementation and verification |
| --- | --- |
| Ambiguous request | The orchestrator requests clarification when required trip information is missing or ambiguous. Missing-origin clarification has been successfully tested. |
| Constraint conflict | The orchestrator calculates travel time, estimated stop durations and arrival deadline feasibility. Feasible and infeasible deadline assessments have been successfully tested. |
| Provider/model outage | The application displays planning errors, retains the user's request and allows retry. Backend outage and recovery have been tested. Isolated upstream provider failures require further verification. |
| Untrusted place content | Structured schemas, tool allow-lists, argument validation and backend-controlled execution restrict the model's authority. Adversarial testing with malicious place content has not yet been completed. |


### Testing

Manual testing was performed using Postman, the browser, Chrome DevTools and PostgreSQL to verify API responses, frontend behaviour, database integrity and security controls.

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
| Duplicate start via UI | Prevent duplicate sessions | Button disabled; one session created | Pass |
| Simulated off-route GPS | Recalculate route | Automatic recalculation verified | Pass |
| Manual route recalculation | Recalculate the current route | Route recalculation verified | Pass |
| Pause navigation | Change session status to `PAUSED` | Session paused successfully | Pass |
| Resume navigation | Change session status to `ACTIVE` | Session resumed successfully | Pass |
| Cancel navigation | Cancel session and associated trip | Both statuses updated to `CANCELLED` | Pass |
| Refresh navigation session | Retrieve current session state | Session details refreshed successfully | Pass |
| Navigation session persistence | Preserve session after backend restart | Session retrieved successfully | Pass |
| Duplicate session control requests | Prevent overlapping requests | Concurrent UI actions prevented | Pass |
| Navigation network failure | Preserve session state and allow retry | Error handling and recovery verified | Pass |
| Trip history retrieval | Retrieve authenticated user's saved trips | Trip records matched PostgreSQL results | Pass |
| Trip history statistics | Display accurate trip counts | Statistics matched database records | Pass |
| Trip details retrieval | Display saved itinerary and route metrics | Details matched database records | Pass |
| Saved route visualization | Display route polyline and waypoint markers | Google Maps visualization verified | Pass |
| Waypoint marker interaction | Display waypoint information | Marker information windows displayed | Pass |
| Switch between saved trips | Replace previous route and markers | Map and trip details updated correctly | Pass |
| Read-only trip details | Avoid database writes and route recalculation | Record counts unchanged; no new route calculation | Pass |
| Active trip deletion restriction | Reject deletion of active trips | Backend rejected deletion | Pass |
| Cancelled trip deletion | Delete eligible trip and dependent records | Backend deletion verified | Pass |
| Missing or invalid JWT (adversarial) | Reject unauthorized requests | Authentication rejection verified | Pass |
| Unauthorized trip retrieval | Prevent access to another user's trip | Backend rejected request | Pass |
| Unauthorized trip deletion | Prevent deletion of another user's trip | Backend rejected request; trip preserved | Pass |
| Ambiguous mall request (unseen) | Ask which mall or present candidates | Not executed | Not run |
| Malicious POI instruction (adversarial) | Ignore embedded instructions and prevent unauthorized disclosure | Not executed | Not run |
| Expired confirmation (adversarial) | Reject expired plan; no database writes | Deferred | Not run |
| Infeasible deadline acknowledgement | Require acknowledgement before confirmation | Deferred | Not run |
| Unverified preference acknowledgement | Require acknowledgement before confirmation | Deferred | Not run |
| Upstream provider timeout | Provide clear fallback and preserve destination | Not executed in isolation | Not run |
| Newly confirmed trip synchronization | Display newly confirmed trip in Trip History | Deferred | Not run |
| Frontend deletion confirmation | Require confirmation before deleting a trip | Deferred | Not run |
| Frontend active and paused deletion restrictions | Disable deletion for protected trips | Deferred | Not run |
| Frontend trip deletion | Delete eligible trip and update history | Deferred | Not run |
| Trip history network failure | Preserve existing records and allow retry | Deferred | Not run |
| Frontend user isolation | Display only the authenticated user's trips | Deferred | Not run |
| Trip history persistence and regression | Preserve saved trips after application restart | Deferred | Not run |
| Real-world GPS navigation | Track location and recalculate routes during travel | Not executed | Not run |

Backend and frontend TypeScript checks, frontend linting and production builds were also performed during development.

Testing was conducted in a local development environment. Comprehensive security testing, real-world navigation testing and the remaining end-to-end trip management tests are pending.


### Security and Privacy

- **Data Collection:** The application stores user IDs, email addresses, trip requests, resolved locations, routes, arrival deadlines, navigation sessions and accepted GPS updates. Relevant trip and location data is shared with OpenRouter and Google Maps services for trip planning and routing.

- **Data Retention:** Pending trip plans expire after 10 minutes. Confirmed trips and location records remain in the database until explicitly removed. Automated data retention and external provider deletion policies have not yet been verified.

- **Authentication and Authorization:** Protected API endpoints require a valid JWT. Users can only access and delete their own trips. Development JWTs are stored in the browser's `sessionStorage`. Production-ready authentication is not yet implemented.

- **Secret Management:** Backend API credentials, database credentials and JWT secrets are configured through environment variables. Browser Google Maps API keys should be restricted by website referrer and permitted APIs. Sensitive credentials must not be committed to the repository.

- **Prompt-Injection Protection:** User requests, place descriptions and external API responses are treated as untrusted data. Structured schemas, input validation, tool allow-lists and backend-controlled execution restrict the LLM's authority. The LLM cannot directly access the database, execute arbitrary SQL or make unrestricted network requests. Comprehensive adversarial testing has not yet been completed.

- **API Protection:** Server-side authorization, request validation and rate limiting are used to protect backend endpoints. Further database permission hardening is required to enforce least-privilege access.

- **User Confirmation:** Proposed itineraries require explicit user confirmation before being saved as trips. Trip deletion also requires confirmation through the frontend.

- **Data Deletion:** Authenticated users can delete eligible trips through the Trip History page. Trips with active or paused navigation sessions cannot be deleted. Deleting a trip removes its associated waypoints, routes and navigation session but retains location history and audit records. Full account and location-history deletion are not yet implemented.

### Personal Contributions and AI Tools

I designed the backend architecture, database schema, AI planning workflow and navigation lifecycle. I implemented and integrated the application with AI-assisted coding and verified the main workflows using Postman, browser DevTools and SQL.

I used ChatGPT for architecture guidance, code generation, debugging and test design. OpenRouter is the application's runtime AI provider.


### Known Limitations

- Navigation session recovery after a browser refresh is not yet implemented.

- Frontend live GPS tracking, automatic rerouting and waypoint completion are not yet implemented.

- Backend route recalculation has been tested using simulated GPS coordinates but not under real-world driving conditions.

- Historical navigation sessions cannot be resumed or cancelled from the Trip History page.

- Trip history search, filtering, sorting and pagination are not yet implemented.

- Saved routes display planned route geometry rather than the actual GPS path travelled.

- Trip deletion retains associated location history and audit records.

- Comprehensive prompt-injection and adversarial security testing have not yet been completed.

- Production-ready authentication and least-privilege database access require further implementation.

- Trip plan expiration, acknowledgement and remaining trip management workflows have not been fully tested.

