# Design Document: Multi-Page Timetable System

## Overview

The Multi-Page Timetable System is a full-stack web application that enables school administrators to generate optimized class timetables through a guided portal. An admin logs in, enters institutional data (subjects, teachers, classes), stores it in a database, then triggers an AI engine to generate a downloadable timetable. The system supports seven interchangeable scheduling algorithms as selectable strategies.

### Design Goals

- Strict linear flow: Login → Data Entry → Generate → Download
- Admin-only access with JWT-based authentication
- Persistent MongoDB storage for all configuration and generated timetables
- Multi-algorithm AI engine with a shared interface (CSP, GA, SA, Tabu, NN, RL, Hybrid)
- Clean separation between React frontend, Node.js/Express backend, and AI engine layer

### Technology Stack

- **Frontend**: React 18 with React Router v6, Material-UI components
- **Backend**: Node.js with Express, JWT authentication, bcrypt password hashing
- **Database**: MongoDB with Mongoose ODM
- **AI Engine**: Multi-algorithm scheduler (CSP, GA, SA, Tabu Search, Neural Network, RL, Hybrid)
- **Export**: PDF and CSV timetable download

## Architecture

### System Architecture Diagram

The following diagram reflects the exact flow from the system design:

```mermaid
flowchart TD
    A([Admin]) --> B[Login]
    B --> C[Open Portal]
    C --> D[Input Data]
    D --> E[Enter Details\nSubjects · Teachers · Classes]
    E --> F[(Store Data\nDatabase)]
    F --> G[Use Data]
    G --> H[Generate Automatic Timetable\nAI Engine]
    H --> I[View & Download]
    I --> J([Download Timetable])

    style A fill:#4A90D9,color:#fff
    style J fill:#4A90D9,color:#fff
    style F fill:#E8A838,color:#fff
    style H fill:#5BAD6F,color:#fff
```

### Component Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                         Admin Browser                            │
│                                                                  │
│  ┌─────────────┐   ┌──────────────────────────┐   ┌──────────┐  │
│  │  Auth Pages │   │      Portal / Wizard      │   │Timetable │  │
│  │ Login/Signup│   │ Step1: Classes            │   │View &    │  │
│  │             │   │ Step2: Teachers           │   │Download  │  │
│  │             │   │ Step3: Schedule + Algo    │   │          │  │
│  └──────┬──────┘   └────────────┬─────────────┘   └────┬─────┘  │
│         │                       │                       │        │
│         └───────────────────────┴───────────────────────┘        │
│                         React Router v6 + AuthContext            │
└──────────────────────────────┬───────────────────────────────────┘
                               │ HTTPS / REST API
                               │ Authorization: Bearer <JWT>
┌──────────────────────────────┴───────────────────────────────────┐
│                      Node.js / Express Backend                   │
│                                                                  │
│  ┌─────────────┐   ┌─────────────────┐   ┌────────────────────┐ │
│  │  Auth Route │   │  Config Routes  │   │  Timetable Routes  │ │
│  │ POST /signup│   │ POST /class     │   │ POST /generate     │ │
│  │ POST /login │   │ POST /teachers  │   │ GET  /             │ │
│  │ POST /logout│   │ POST /schedule  │   │ GET  /history      │ │
│  └──────┬──────┘   │ GET  /config    │   │ GET  /algorithms   │ │
│         │          └────────┬────────┘   └─────────┬──────────┘ │
│         │                   │                       │            │
│         └───────────────────┴───────────────────────┘            │
│                         JWT Auth Middleware                      │
└──────────────────────────────┬───────────────────────────────────┘
                               │ Mongoose ODM
┌──────────────────────────────┴───────────────────────────────────┐
│                          MongoDB Database                        │
│                                                                  │
│   users        configs        timetables                        │
│   ──────       ───────        ──────────                        │
│   _id          _id            _id                               │
│   username     userId         userId                            │
│   email        classes        algorithm                         │
│   passwordHash teachers       schedule[]                        │
│   createdAt    schedule       createdAt                         │
│                createdAt      archivedAt                        │
└──────────────────────────────┬───────────────────────────────────┘
                               │ config data
┌──────────────────────────────┴───────────────────────────────────┐
│                         AI Engine Layer                          │
│                                                                  │
│   BaseScheduler (shared interface: constructor(config, opts))    │
│                    generate() → schedule[]                       │
│                                                                  │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌───────┐ ┌────┐ ┌────┐ ┌───────┐  │
│  │ CSP  │ │  GA  │ │  SA  │ │ Tabu  │ │ NN │ │ RL │ │Hybrid │  │
│  └──────┘ └──────┘ └──────┘ └───────┘ └────┘ └────┘ └───────┘  │
│                    Algorithm Registry (index.js)                 │
└──────────────────────────────────────────────────────────────────┘
```

### Data Flow

The flow follows the diagram strictly:

1. **Admin → Login**: Admin submits credentials to `POST /api/auth/login`. Backend validates, returns JWT.
2. **Login → Open Portal**: Frontend stores JWT, redirects to the wizard portal.
3. **Portal → Input Data → Enter Details**: Admin completes three wizard steps — Classes, Teachers, Schedule.
4. **Enter Details → Store Data → Database**: Each step calls a config API endpoint; data is persisted to MongoDB under the admin's user ID.
5. **Database → Use Data → Generate**: On generation trigger, backend reads config from MongoDB and passes it to the selected AI algorithm.
6. **Generate → View & Download**: Generated schedule is stored in MongoDB and returned to the frontend for display and download (PDF/CSV).

## Components and Interfaces

### Frontend Components

**Auth Pages** (`src/pages/Login.jsx`, `src/pages/Signup.jsx`)
- Login form: email + password → `POST /api/auth/login` → store JWT → redirect to `/wizard`
- Signup form: username + email + password → `POST /api/auth/signup` → redirect to `/login`

**AuthContext** (`src/context/AuthContext.jsx`)
- Provides `login(token)`, `logout()`, `isAuthenticated()` to all components
- Stores JWT in `localStorage`; reads on mount to restore session

**ProtectedRoute** (`src/components/ProtectedRoute.jsx`)
- Wraps wizard and timetable routes; redirects to `/login` if no valid token

**Wizard Portal** (`src/pages/Wizard.jsx`)
- Orchestrates three sequential steps with a stepper UI
- Manages shared form state across steps; preserves data on back-navigation

**Step 1 — Class Configuration** (`src/components/wizard/ClassConfig.jsx`)
- Fields: academic year, section names, number of sections (1–20)
- On submit: `POST /api/config/class`

**Step 2 — Teacher Management** (`src/components/wizard/TeacherManagement.jsx`)
- Add/edit/delete teachers with name and subject specialization
- Assign teachers to courses and sections
- On save: `POST /api/config/teachers`

**Step 3 — Schedule Configuration + Algorithm Selection** (`src/components/wizard/ScheduleConfig.jsx`)
- Fields: working days, start time, end time, period duration (30–120 min)
- Displays calculated periods per day
- Embeds AlgorithmSelector component
- On submit: `POST /api/config/schedule`

**AlgorithmSelector** (`src/components/AlgorithmSelector.jsx`)
- Fetches algorithm list from `GET /api/timetable/algorithms`
- Renders radio group with label and description per algorithm
- Shows expandable options panel for parameterized algorithms (GA, SA, RL)
- Exposes `{ selectedAlgorithm, algorithmOptions }` to parent

**Timetable Display** (`src/pages/Timetable.jsx`)
- Grid: days as columns, time slots as rows
- Each cell: teacher name, course, section
- Filter controls: by section, teacher, day
- Shows which algorithm was used
- Export buttons: PDF, CSV
- Regenerate button (preserves algorithm selection)

### Backend Routes

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/signup` | Create admin account |
| POST | `/api/auth/login` | Authenticate, return JWT |
| POST | `/api/auth/logout` | Invalidate session |
| POST | `/api/config/class` | Save class configuration |
| POST | `/api/config/teachers` | Add/update teacher |
| PUT | `/api/config/teachers/:id` | Update teacher |
| DELETE | `/api/config/teachers/:id` | Remove teacher |
| POST | `/api/config/schedule` | Save schedule configuration |
| GET | `/api/config` | Retrieve full configuration |
| POST | `/api/timetable/generate` | Trigger AI generation |
| GET | `/api/timetable` | Get current timetable |
| GET | `/api/timetable/history` | Get timetables (last 90 days) |
| GET | `/api/timetable/algorithms` | List available algorithms |

All routes except `/api/auth/signup` and `/api/auth/login` require `Authorization: Bearer <JWT>`.

### AI Engine Layer

**BaseScheduler** (`backend/algorithms/baseScheduler.js`)
```js
class BaseScheduler {
  constructor(config, options = {}) { ... }
  generate() { /* returns schedule[] */ }
  getMetadata() { /* returns { name, label, description } */ }
}
```

**Algorithm Registry** (`backend/algorithms/index.js`)
```js
const ALGORITHMS = { csp, ga, sa, tabu, nn, rl, hybrid }
function getScheduler(key, config, options) { ... }
const ALGORITHM_METADATA = [ { name, label, description, defaultOptions } ]
```

**Supported Algorithms**

| Key | Name | Strategy |
|-----|------|----------|
| `csp` | Constraint Satisfaction | Backtracking with forward checking and constraint propagation |
| `ga` | Genetic Algorithm | Population-based evolution with crossover, mutation, elitism |
| `sa` | Simulated Annealing | Probabilistic hill-climbing with cooling schedule |
| `tabu` | Tabu Search | Neighborhood search with tabu list to avoid cycling |
| `nn` | Neural Network | Greedy assignment guided by feedforward network scores |
| `rl` | Reinforcement Learning | Q-learning over sequential slot assignment decisions |
| `hybrid` | Hybrid | Chained pipeline (e.g. CSP seeds GA or SA refinement) |

All algorithms accept `config` (from MongoDB) and `options` (user-supplied parameters) and return a uniform `schedule[]` array.

## Data Models

### User

```js
{
  _id: ObjectId,
  username: String,          // required, unique
  email: String,             // required, unique, lowercase
  passwordHash: String,      // bcrypt hash, never returned in responses
  createdAt: Date
}
```

### Config

```js
{
  _id: ObjectId,
  userId: ObjectId,          // ref: User
  classes: {
    academicYear: String,
    sections: [String],
    numberOfSections: Number  // 1–20
  },
  teachers: [{
    _id: ObjectId,
    name: String,
    subject: String,
    assignments: [{ course: String, section: String }]
  }],
  schedule: {
    workingDays: [String],    // e.g. ['Monday', 'Tuesday', ...]
    startTime: String,        // HH:MM
    endTime: String,          // HH:MM
    periodDuration: Number,   // minutes, 30–120
    periodsPerDay: Number     // calculated
  },
  updatedAt: Date
}
```

### Timetable

```js
{
  _id: ObjectId,
  userId: ObjectId,           // ref: User
  algorithm: String,          // algorithm key used
  algorithmOptions: Object,   // options passed to scheduler
  schedule: [{
    day: String,
    slot: Number,
    startTime: String,
    endTime: String,
    teacher: String,
    course: String,
    section: String
  }],
  createdAt: Date,
  archivedAt: Date            // set when superseded by a new generation
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: No teacher double-booking

*For any* generated timetable, no teacher should appear in more than one schedule entry sharing the same day and time slot.

**Validates: Requirements 7.2**

### Property 2: No section double-booking

*For any* generated timetable, no section should have more than one course scheduled at the same day and time slot.

**Validates: Requirements 7.3**

### Property 3: GA fitness is non-decreasing across generations

*For any* run of the Genetic Algorithm, the best fitness score recorded at generation N must be greater than or equal to the best fitness score at generation N-1 (elitism preserves the best solution).

**Validates: Requirements 7.4**

### Property 4: SA energy convergence

*For any* run of Simulated Annealing, the energy (conflict count) of the final solution must be less than or equal to the energy of the initial solution.

**Validates: Requirements 7.4**

### Property 5: Tabu Search non-cycling

*For any* run of Tabu Search with an active tabu list, the same solution must not appear in two consecutive iterations.

**Validates: Requirements 7.4**

### Property 6: RL Q-value convergence

*For any* training run of the RL scheduler, Q-values for conflict-free actions must be non-decreasing across episodes.

**Validates: Requirements 7.4**

### Property 7: Hybrid output is no worse than CSP baseline

*For any* input configuration, the number of constraint violations in the Hybrid scheduler output must be less than or equal to the number of violations in the CSP-only output on the same input.

**Validates: Requirements 7.2, 7.3, 7.4**

### Property 8: Whitespace-only section names are rejected

*For any* class configuration input where a section name is composed entirely of whitespace characters, the system must reject the input and leave the stored configuration unchanged.

**Validates: Requirements 4.2, 10.1**

### Property 9: Config round-trip persistence

*For any* valid configuration submitted by an admin, retrieving that configuration via `GET /api/config` must return data equivalent to what was submitted.

**Validates: Requirements 9.1, 9.2**

### Property 10: Password is never stored in plaintext

*For any* admin account, the value stored in the `passwordHash` field must not equal the plaintext password submitted during signup.

**Validates: Requirements 1.7**

### Property 11: Expired sessions are rejected

*For any* JWT token whose expiration timestamp is in the past, all protected API endpoints must return HTTP 401 Unauthorized.

**Validates: Requirements 2.3, 2.4**

## Error Handling

### Authentication Errors

| Scenario | Response |
|----------|----------|
| Duplicate email on signup | 400 `{ error: "Email already registered" }` |
| Invalid credentials on login | 401 `{ error: "Invalid email or password" }` |
| Missing or expired JWT | 401 `{ error: "Unauthorized" }` |

### Validation Errors

| Scenario | Response |
|----------|----------|
| Number of sections outside 1–20 | 400 with field-level error |
| Period duration outside 30–120 min | 400 with field-level error |
| Start time not before end time | 400 with field-level error |
| No teachers assigned | 400 `{ error: "At least one teacher required" }` |
| Unknown algorithm key | 400 `{ error: "Unknown algorithm: <key>" }` |

### Generation Errors

| Scenario | Response |
|----------|----------|
| No valid solution within 60 s | 408 `{ error: "Constraint conflict — no solution found", suggestions: [...] }` |
| Database connection failure | 503 `{ error: "Database unavailable, please retry" }` |
| Internal scheduler error | 500 `{ error: "Generation failed", algorithm: "<key>", detail: "..." }` |

All errors are logged server-side with stack traces. The frontend displays inline messages for 400 errors and toast notifications for 5xx errors, with a retry button for transient failures.

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:
- **Unit tests** verify specific examples, integration points, and error conditions.
- **Property tests** verify universal invariants across randomly generated inputs.

### Unit Tests

- Auth endpoints: valid signup, duplicate email, valid login, invalid login, logout
- Config endpoints: class validation (boundary values 1, 20, 0, 21), teacher CRUD, schedule time validation
- Algorithm registry: correct class returned per key, unknown key returns 400
- Timetable retrieval: current timetable, history within 90 days
- Frontend: AlgorithmSelector renders all algorithms, parameter panels appear for GA/SA/RL
- Frontend: wizard step progression locks/unlocks correctly

### Property-Based Tests

Property-based testing library: **fast-check** (JavaScript, works in both Node.js and browser test environments).

Each property test runs a minimum of **100 iterations**.

Each test is tagged with a comment in the format:
`// Feature: multi-page-timetable-system, Property <N>: <property_text>`

| Property | Test Description |
|----------|-----------------|
| P1 | Generate random configs, run each algorithm, assert no teacher appears twice in same day+slot |
| P2 | Generate random configs, run each algorithm, assert no section appears twice in same day+slot |
| P3 | Run GA on random configs, assert `max(fitness[0..N]) <= max(fitness[0..N+1])` for all N |
| P4 | Run SA on random configs, assert `energy(final) <= energy(initial)` |
| P5 | Run Tabu on random configs, assert consecutive solutions differ |
| P6 | Run RL training on random configs, assert Q-values for conflict-free actions are non-decreasing |
| P7 | Run Hybrid and CSP on same random config, assert `conflicts(hybrid) <= conflicts(csp)` |
| P8 | Generate whitespace-only section names, assert config endpoint returns 400 and DB unchanged |
| P9 | Generate valid configs, POST then GET, assert deep equality |
| P10 | Generate random passwords, sign up, assert stored hash !== plaintext |
| P11 | Generate expired JWTs, call protected endpoints, assert all return 401 |
