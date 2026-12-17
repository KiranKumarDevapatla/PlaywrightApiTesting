# Playwright API Testing Framework (JavaScript)

Hands-on REST API automation and SDET learning repository built with **Playwright Test** (`APIRequestContext` / `request` fixture) against the [Restful Booker](https://restful-booker.herokuapp.com/) practice API.

---

## Tech Stack

- **Test Runner & HTTP Client:** [Playwright Test](https://playwright.dev/) (`@playwright/test`)
- **Dynamic Test Data:** [`@faker-js/faker`](https://fakerjs.dev/) & [`luxon`](https://moment.github.io/luxon/)
- **JSON Schema Validation:** [`ajv`](https://ajv.js.org/)
- **CI/CD:** GitHub Actions (`.github/workflows/playwright.yml`)

---

## Project Structure

```text
.
├── .github/workflows/
│   └── playwright.yml                    # CI workflow for Playwright tests
├── api/
│   └── BookingClient.js                  # Reusable API client layer
├── docs/
│   ├── SDET_Notes.md                     # Study notes & learning progress tracker
│   └── Interview_Questions.md            # SDET interview Q&A log with evaluations
├── testdata/
│   ├── post_request.json                 # Static booking payload
│   └── post_request_dynamic_jsonfile.json# Parameterized JSON template
├── tests/
│   ├── 01_post_static_inline.spec.js     # POST with inline static payload
│   ├── 02_post_static_json.spec.js       # POST loading external static JSON
│   ├── 03_post_dynamic_faker.spec.js     # POST with Faker + Luxon dynamic dates
│   ├── 04_post_dynamic_template.spec.js  # POST with formatted JSON template
│   ├── 05_post_negative_missing_field.spec.js # Negative POST & safe .text() error handling
│   ├── 06_get_chained_booking.spec.js    # API chaining (POST -> GET) + header checks
│   ├── 07_put_auth_full_update.spec.js   # Auth token + PUT full replacement + GET check
│   ├── 08_patch_auth_partial_update.spec.js # Auth token + PATCH partial update + preservation check
│   ├── 09_delete_auth_and_verify.spec.js # Auth token + DELETE + 404 persistence verification
│   ├── 10_json_schema_validation_ajv.spec.js # Contract & type validation using Ajv
│   ├── 11_boundary_data_driven.spec.js   # Data-driven boundary-value tests (loop + factory)
│   ├── 12_response_time_headers.spec.js  # Latency SLA (performance.now) & HTTP headers check
│   └── 13_api_client_crud.spec.js        # Full CRUD workflow via BookingClient + finally cleanup
├── utils/
│   └── common.js                         # String formatting utility for JSON templates
├── .env.example                          # Environment variables template (copy to .env)
├── package.json
└── playwright.config.js                  # dotenv config, baseURL, and 'api' project
```

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Install Playwright (if running in a fresh environment)
```bash
npx playwright install
```

---

## Running Tests

### Run all API tests (single execution via `api` project)
```bash
npx playwright test
```

### Run a specific spec file
```bash
npx playwright test tests/13_api_client_crud.spec.js
```

### Open the HTML Test Report
```bash
npx playwright show-report
```

---

## Concepts Covered

| Area | Covered Topics | Spec Reference |
| :--- | :--- | :--- |
| **POST & Data Generation** | Static payloads, external JSON, Faker, Luxon (`yyyy-MM-dd`), negative testing | `01` – `05` |
| **GET & API Chaining** | Path parameters, response header checks (`content-type`), test isolation | `06` |
| **Auth, PUT & PATCH** | Token generation (`/auth`), `Cookie` auth header, full vs partial updates, idempotency | `07` – `08` |
| **DELETE & Verification** | Authenticated deletion, non-JSON responses, follow-up `404` persistence check | `09` |
| **Contract & Boundary Testing** | JSON Schema validation (`Ajv`, `additionalProperties: false`), data-driven BVA loops | `10` – `11` |
| **SLA & HTTP Metadata** | Response time SLA (`performance.now()`), `content-type` & `date` headers | `12` |
| **Config & API Client** | `.env` secrets, dedicated `api` project, reusable `BookingClient` + `finally` cleanup | `07`, `13` |

---

## Learning Roadmap (Phases 1–7)

### Phase 1: API Testing Fundamentals
- [x] What is an API & REST architecture
- [x] HTTP methods (`POST`, `GET`, `PUT`, `PATCH`, `DELETE`) & status codes (`2xx`, `4xx`, `5xx`)
- [x] Request & response structure, headers, query parameters, path parameters, JSON payloads
- [x] Authentication vs authorization & stateless communication

### Phase 2: CRUD Operations *(Completed)*
- [x] `POST` – Create resource (static, dynamic, negative)
- [x] `GET` – Retrieve resource (API chaining & header validation)
- [x] `PUT` – Full resource update (with auth token)
- [x] `PATCH` – Partial resource update (changed + unchanged field verification)
- [x] `DELETE` – Delete resource & `404` persistence check

### Phase 3: Advanced API Testing *(Completed)*
- [x] Authentication mechanisms & token handling
- [x] Dynamic test data & API chaining
- [x] Idempotency & negative testing
- [x] JSON Schema validation (`Ajv`) & API contract checks
- [x] Boundary-value testing & data-driven loops
- [x] Response time (SLA) validation
- [x] HTTP headers & caching

### Phase 4: Playwright API Automation *(In Progress)*
- [x] `APIRequestContext` & `request` fixture
- [x] Reusable request methods (`BookingClient`)
- [x] Environment configuration (`.env` + `.env.example`)
- [ ] Custom API fixtures & test hooks
- [x] Assertions & response validation patterns

### Phase 5: Professional Framework Development
- [ ] Modular architecture & reusable API client
- [ ] Environment-based configuration & centralized test data
- [ ] Fixtures, custom assertions, logging & error handling
- [ ] Schema validation integration, test data management & cleanup mechanisms
- [ ] Reporting & configuration management

### Phase 6: CI/CD and DevOps
- [ ] Git & GitHub best practices
- [ ] GitHub Actions workflows
- [ ] Environment variables & CI secrets
- [ ] Automated & parallel test execution
- [ ] Test reports, failure artifacts & CI debugging

### Phase 7: Advanced SDET Concepts
- [ ] API + UI integration testing in Playwright
- [ ] API contract testing & microservices testing
- [ ] Database validation
- [ ] Performance & security testing fundamentals
- [ ] Docker fundamentals & scalable automation architecture
- [ ] AI-assisted failure analysis

---

## Study & Interview Notes

- [SDET & Playwright API Study Notes](docs/SDET_Notes.md)
- [SDET Interview Questions Log](docs/Interview_Questions.md)
