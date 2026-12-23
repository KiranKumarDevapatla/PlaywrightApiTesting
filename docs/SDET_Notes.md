# SDET & Playwright API Automation Study Notes

**Stack:** Playwright Test (`APIRequestContext` / `request` fixture) + JavaScript + `@faker-js/faker` + `luxon`  
**Practice Application:** Restful Booker (`https://restful-booker.herokuapp.com`)

---

## 1. Learning Progress Tracker

| Topic | Theory | Hands-on | Debugging | Interview Readiness | Overall Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Phase 1: API Fundamentals | In Progress | In Progress | Not Started | Not Started | **In Progress** |
| Phase 2: `POST` – Create Resource | Completed | Completed | Completed | Completed | **Completed** |
| Phase 2: `GET` – Retrieve Resource | Completed | Completed | Completed | Completed | **Completed** |
| Phase 2: `PUT` – Full Update | Completed | Completed | Completed | Completed | **Completed** |
| Phase 2: `PATCH` – Partial Update | Completed | Completed | Completed | Completed | **Completed** |
| Phase 2: `DELETE` – Delete Resource | Completed | Completed | Completed | Completed | **Completed** |
| Phase 3: JSON Schema Validation (`Ajv`) | Completed | Completed | Completed | Completed | **Completed** |
| Phase 3: Boundary-Value & Data-Driven Tests | Completed | Completed | Completed | Completed | **Completed** |
| Phase 3: Response Time SLA & Headers | Completed | Completed | Completed | Completed | **Completed** |
| Phase 4: `.env` Config & API Project | Completed | Completed | Completed | Completed | **Completed** |
| Phase 4: `APIRequestContext` & API Client | Completed | Completed | Completed | Completed | **Completed** |
| Phase 4: Custom Fixtures & Test Hooks | Completed | Completed | Completed | Completed | **Completed** |
| Phase 5: Centralized Test Data Factory | Completed | Completed | Completed | Completed | **Completed** |
| Phase 5: Schemas & Custom Assertions | Completed | Completed | Completed | Completed | **Completed** |
| Phase 5: Base Client, Logging & Errors | Completed | Completed | Completed | Completed | **Completed** |
| Phase 6: CI/CD & GitHub Actions | Completed | Completed | Completed | Completed | **Completed** |
| Phase 7: API + UI Hybrid Integration | Completed | Completed | Completed | Completed | **Completed** |
| Phase 7: AI Failure Triage & Reporting | Completed | Completed | Completed | Completed | **Completed** |
| Phase 7: Microservices & Contract Testing | Completed | Completed | Completed | Completed | **Completed** |
| Phase 7: Database Validation | Completed | Completed | Completed | Completed | **Completed** |
| Phase 7: API Security Fundamentals | Completed | Completed | Completed | Completed | **Completed** |
| Phase 7: Performance Testing Basics | Completed | Completed | Completed | Completed | **Completed** |
| Phase 7: Docker & Scalable Architecture | Completed | Completed | Completed | Completed | **Completed** |

---

## 2. Playwright API Testing: `POST` (Creating Resources)

### Key Concepts Learned

#### A. Status Code Assertions in Playwright (`toBeTruthy()` vs `toBe(statusCode)`)
- **Problem:** `expect(response.status()).toBeTruthy()` only checks JavaScript truthiness. Any non-zero number (including `404` or `500`) is truthy, so it does **not** verify a specific HTTP status code.
- **Playwright Best Practice:** Assert the exact expected HTTP status code (e.g., `expect(response.status()).toBe(200)` or `201`), optionally paired with `expect(response.ok()).toBeTruthy()` for `2xx` checks.

#### B. Handling Dynamic Test Data & Date Formatting (`luxon`)
- **Bug Caught:** `DateTime.now().toFormat('yyyy-mm-dd')` formats **minutes** (`mm`), not **months** (`MM`).
- **Fix:** Always use `'yyyy-MM-dd'` for ISO date strings (`YYYY-MM-DD`).

#### C. Circular ("Echo") Assertions & Time-Dependent Flakiness
- **Circular Assertion:** Comparing a response property only against the same unvalidated input variable (`expect(res.field).toBe(inputVar)`) proves the API echoed your input—it does **not** prove the input or stored format was valid.
- **Time-Dependent Flakiness:** Using `mm` (minutes `00`–`59`) causes tests to pass during minutes `01`–`12` (valid month range) and fail or send corrupt dates during minutes `13`–`59`. Never let test validity depend on wall-clock time.

#### D. Negative Testing (Theory — 20%)
- **What it is:** Sending invalid, incomplete, or unexpected payloads (missing required fields, wrong data types, empty body) via `request.post()` to verify how an API rejects bad input.
- **Why it is required:** Happy-path tests only verify cooperative clients. Production APIs must reject bad requests cleanly (`4xx`) before touching persistence/database layers, rather than crashing (`5xx`) or storing corrupt data.
- **How it works internally:** The API's request validation layer (schema/DTO validator) checks required keys and data types before running business logic or DB writes.

#### E. Reading Error Responses Safely in Playwright (`response.text()` vs `response.json()`)
- Error responses (`4xx` / `5xx`) from APIs are often plain text or HTML rather than JSON.
- Calling `await response.json()` on non-JSON responses throws a `SyntaxError` and crashes the Playwright test before assertions run.
- **Playwright Best Practice:** Check `response.headers()['content-type']` or use `await response.text()` when handling/logging error responses.

#### F. Running Single-Project API Tests in Playwright
- By default, `playwright.config.js` configures multiple browser projects (`chromium`, `firefox`, `webkit`).
- Since `request` (`APIRequestContext`) makes direct HTTP calls without launching a browser, running across 3 browser projects repeats every API test 3 times unnecessarily.
- Target one project during development (or configure a dedicated `api` project later):
  ```powershell
  npx playwright test tests/<file>.spec.js --project=chromium
  ```

---

## 3. Playwright API Testing: `GET` (Retrieving Resources)

### Key Concepts (Theory — 20%)
- **Collection vs Single-Resource Endpoints:**
  - `GET /resources` — retrieves a collection/list (commonly filtered with **query parameters**, e.g. `?name=value`).
  - `GET /resources/:id` — retrieves a single resource using a **path parameter** (`:id`).
- **Safe & Idempotent:** `GET` only reads data; it never modifies server state and should not send a request body. Calling `GET` once or 10 times leaves the server state identical.
- **Path Parameter vs Query Parameter (Interview Key):**
  - **Path Parameter (`/resources/123`):** Identifies a *specific* resource.
  - **Query Parameter (`/resources?status=active`):** Filters, searches, paginates, or sorts a *collection*.
- **API Chaining & Test Isolation in Playwright:**
  - Never hardcode existing IDs (like `request.get('/resources/1')`) in automated tests—shared records can be modified or deleted by other tests or users, causing flaky failures.
  - Instead, use **API chaining**: create a fresh resource via `request.post()`, extract its generated `id` from the JSON response, and pass it to `request.get(\`/resources/${id}\`)`.
- **Validating Headers in Playwright:**
  - Use `response.headers()` (note: Playwright normalizes header keys to **lowercase**, e.g. `response.headers()['content-type']`) to verify the API returns the expected media type (e.g., `application/json`).

---

## 4. Playwright API Testing: Authentication & `PUT` (Full Update)

### Key Concepts (Theory — 20%)
- **What `PUT` Does:** `PUT /resources/:id` performs a **full replacement** of an existing resource. You must send the **entire resource payload** (all required fields), not just the changed field.
- **Why Authentication Is Required:** Modifying or deleting resources is protected so unauthorized callers cannot alter server data.
  - **Authentication** verifies *who you are* (e.g. exchanging credentials at `/auth` or `/login` for a token -> `401 Unauthorized` if invalid/missing).
  - **Authorization** verifies *what you are permitted to do* (`403 Forbidden` if authenticated but lacking permission).
- **Passing Auth Tokens in Playwright `request`:**
  - Bearer token: `headers: { Authorization: \`Bearer ${token}\` }`
  - Cookie session token (used by Restful Booker): `headers: { Cookie: \`token=${token}\` }`
  - API key / Basic auth: `headers: { 'x-api-key': key }`
- **Idempotency (Interview Key):** `PUT` is **idempotent**—sending the identical `PUT` payload once or 5 times leaves the resource in the exact same state (unlike `POST`, which creates 5 separate records).
- **Security Practice:** Never commit real credentials or API tokens in source code; read them from environment variables (`process.env`) or CI secrets.

---

## 5. Playwright API Testing: `PATCH` (Partial Resource Update)

### Key Concepts (Theory — 20%)
- **What `PATCH` Does:** `PATCH /resources/:id` updates **only the specific fields** included in the request body, leaving all other existing fields untouched.
- **Why It Is Required:** Avoids resending large payloads just to change one or two properties, and reduces the risk of overwriting concurrent changes to other fields.
- **Idempotency Nuance (Interview Key):**
  - `PUT` is **always idempotent**.
  - `PATCH` is **not guaranteed to be idempotent** by HTTP specification—a value assignment (`{ name: "Alice" }`) is idempotent, whereas a relative operation (`{ incrementBalance: 10 }`) changes state on every call.
- **Playwright Validation Rule for `PATCH`:**
  - Always assert **both**:
    1. The patched fields changed to the new values.
    2. All **unpatched fields remained unchanged** (still match the original resource values). Otherwise, you miss backend bugs where `PATCH` accidentally wipes unmentioned fields.
- **`.toEqual()` vs `.toMatchObject()` in Playwright:**
  - `.toEqual(expected)` requires an **exact 1-to-1 key match** (fails if the API adds extra keys like `id` or `updatedAt`).
  - `.toMatchObject(expected)` verifies every key inside `expected` matches, while **ignoring extra keys** on the response object.
  - Combined with object spread (`expect(patchBody).toMatchObject({ ...initialData, ...patchData })`), it verifies **both** changed and unchanged fields even when the response includes server-generated metadata (`id`, `createdAt`).

---

## 6. Playwright API Testing: `DELETE` (Resource Deletion & Cleanup)

### Key Concepts (Theory — 20%)
- **What `DELETE` Does:** `DELETE /resources/:id` removes a specific resource (usually authenticated via `Authorization` or `Cookie` header, with no request body).
- **Expected Status Codes:**
  - Standard REST APIs return **`200 OK`**, **`202 Accepted`**, or **`204 No Content`** (empty body—calling `.json()` on `204` throws a `SyntaxError`!).
  - *(Sandbox quirk: Restful Booker returns `201 Created` on `DELETE` instead of `200`/`204`.)*
- **Idempotency:** `DELETE` is **idempotent in state** (deleting once or 5 times leaves the resource deleted, though the second call often returns `404 Not Found` instead of `200`/`204`).
- **Two-Step Verification Rule:** Never trust `DELETE` status code alone—always chain a follow-up `GET /resources/:id` and assert **`404 Not Found`** to confirm the record was actually removed from persistence.
- **Test Cleanup Best Practice:** Every test creating data via `POST` should clean up its resource (via `afterEach` or fixture teardown) so shared test environments stay clean.

---

## 7. Playwright API Testing: JSON Schema Validation (Phase 3)

### Key Concepts (Theory — 20%)
- **What It Is:** Validating the **structure, required fields, data types, and constraints** of an API's JSON response against a formal **blueprint/contract** (using a validator like **Ajv**), regardless of specific dynamic values.
- **Why It Is Required:**
  - Value-based assertions (`toBe("Alice")`) don't work when fields are unpredictable (e.g., server-generated `id`, `token`, timestamps, or collection lists).
  - Because JavaScript is dynamically typed, if an API silently returns `"age": "28"` (string) instead of `28` (integer), or drops a required field, or leaks an internal field, schema validation catches the **contract violation** immediately.
- **Core JSON Schema Keywords:**
  - `type`: Expected data type (`"object"`, `"array"`, `"string"`, `"number"`, `"integer"`, `"boolean"`).
  - `required`: Array of property names that **must** exist on the object.
  - `properties`: Rules/types for each key (can nest another `"object"` or `"array"` inside).
  - `additionalProperties: false`: Rejects any unexpected extra keys not listed in `properties`.
  - `items`: For `"array"` schemas, defines the schema every element in the array must match.
- **How Ajv Works in Playwright (3 Steps):**
  1. Parse JSON: `const body = await response.json();`
  2. Compile schema: `const ajv = new Ajv({ allErrors: true }); const validate = ajv.compile(schema);`
  3. Validate & assert: `const isValid = validate(body); expect(isValid, JSON.stringify(validate.errors)).toBe(true);`
- **Interview Key:** *"How do you validate dynamic API responses whose values change every run?"* -> Use **JSON Schema validation** (`Ajv` / `Zod`) to enforce structure, types, and required fields.

---

## 8. Playwright API Testing: Boundary-Value & Data-Driven Testing (Phase 3)

### Key Concepts (Theory — 20%)
- **What Boundary-Value Analysis (BVA) Is:** Testing inputs right **at**, **just below**, and **just above** valid edges/limits (e.g. `0`, `-1`, `1`, empty string `""`, very long strings, `endDate === startDate`, `endDate < startDate`).
- **Why It Is Required:** Backend defects frequently cluster around boundary conditions (`>` vs `>=`, missing negative-number checks, integer overflow, or missing date-order validation).
- **Data-Driven Testing in Playwright:** Instead of copy-pasting the same `test(...)` block 5 times for 5 inputs, define an array of test-case objects (`[{ name, override, expectedStatus }, ...]`) and loop with `for (const tc of testCases) { test(tc.name, async ({ request }) => { ... }); }` so Playwright generates an isolated test per case in the report.
- **Factory Functions & Shallow Spread Trap:** Always build base payloads using a factory function (`() => ({ ... })`) so each test gets a fresh copy. Remember `{ ...base, ...override }` is a **shallow merge**—if `override` replaces a nested object like `address: { city: "" }`, spread the nested object separately (`address: { ...base.address, ...override.address }`) so sibling keys like `zip` aren't wiped out.

---

## 9. Playwright API Testing: Response Time (SLA) & HTTP Headers (Phase 3)

### Key Concepts (Theory — 20%)
- **Response Time (SLA) Validation:** Measuring request-to-response latency and asserting it stays within a performance threshold (e.g., `< 500ms` for internal APIs, `< 2000–3000ms` for public sandboxes).
- **Why It Matters:** Functional assertions (`200 OK` + valid JSON) pass even if an unindexed query makes an endpoint take 10+ seconds. *(Note: Playwright checks **single-request latency SLAs**; heavy concurrent load testing uses tools like k6 or JMeter.)*
- **Measuring Latency in Playwright (`performance.now()` vs `Date.now()`):**
  - Playwright's `APIResponse` does not include a built-in `.responseTime` property.
  - Wrap `await request.get(...)` with **`performance.now()`** (monotonic high-resolution timer, immune to system clock jumps):
    ```js
    const start = performance.now();
    const res = await request.get("/endpoint");
    const durationMs = performance.now() - start;
    expect(durationMs).toBeLessThan(2000);
    ```
- **HTTP Response Headers & Caching:**
  - `content-type`: Confirms response media type (`application/json`).
  - `cache-control`: Controls caching (`no-store` / `no-cache` expected on sensitive auth/user endpoints so proxies don't cache private responses).
  - `x-request-id` / `date` / `etag`: Useful for log correlation, freshness, and conditional caching.

---

## 10. Playwright API Automation: Environment Config & API Project (Phase 4)

### Key Concepts (Theory — 20%)
- **Why `.env` Configuration Is Mandatory:**
  - Keeps **environment URLs** (`Dev`, `QA`, `Staging`) and **credentials/secrets** outside source code.
  - Never commit `.env` to Git (add it to `.gitignore`). Commit only a placeholder **`.env.example`** so teammates know which variables are required. In CI/CD, inject secrets via GitHub Actions Secrets.
- **How `dotenv` Works in Playwright:**
  - `dotenv.config()` loads variables from `.env` into Node's `process.env` when `playwright.config.js` starts.
  - Config reads `process.env.BASE_URL`, and tests read `process.env.API_USERNAME` / `process.env.API_PASSWORD`.
- **Dedicated `api` Project in `playwright.config.js`:**
  - Replacing the 3 default browser projects (`chromium`, `firefox`, `webkit`) with a single `{ name: 'api' }` project prevents API tests from executing 3 times unnecessarily and removes the need for `--project=chromium`.

---

## 11. Playwright API Automation: `APIRequestContext` & Reusable API Client (Phase 4)

### Key Concepts (Theory — 20%)
- **`APIRequestContext` (`request` fixture vs `playwrightRequest.newContext()`):**
  - Playwright's `request` fixture automatically creates and disposes an `APIRequestContext` using `baseURL` and `extraHTTPHeaders` from `playwright.config.js`.
  - When you need multiple isolated sessions in one test (e.g., Admin vs regular user) or requests inside `beforeAll`, create a manual context via `await playwrightRequest.newContext({ baseURL, extraHTTPHeaders })` and clean it up with `await context.dispose()`.
- **Reusable API Client Class (Service Layer / POM for APIs):**
  - Wraps endpoint URLs, headers, and HTTP verbs into a class (e.g., `api/BookingClient.js`) instead of duplicating raw `request.post("/booking", ...)` across every spec file.
  - **Design Rule (Interview Key):** Client methods should send requests and return `APIResponse` (no `expect(...)` inside client methods), so both **positive** and **negative** tests can reuse the exact same client methods.

---

## 12. Playwright API Automation: Custom Fixtures & Test Hooks (Phase 4)

### Key Concepts (Theory — 20%)
- **Playwright Fixtures (`test.extend()`):** Extend `base.test` to inject ready-to-use dependencies (`{ bookingApi, authToken, testBooking }`) directly into test functions.
- **How Setup + Auto-Teardown Works:** Code before `await use(value)` runs as **setup**; code inside `finally` after `await use(value)` runs as **guaranteed teardown**—even if the test fails!
- **Fixtures vs `beforeEach` / `afterEach` Hooks (Interview Key):**
  - Hooks (`beforeEach`/`afterEach`) run for every test in that file unconditionally, rely on shared mutable `let` variables, and aren't reusable across files.
  - Fixtures are **lazy/on-demand** (only run when a test requests them), **encapsulate setup + teardown together**, **work across all test files**, and support `{ scope: 'test' }` vs `{ scope: 'worker' }`.

---

## 13. Phase 5: Professional Framework – Centralized Test Data Factory

### Key Concepts (Theory — 20%)
- **Single Source of Truth:** Instead of repeating dynamic Faker/Luxon payload objects across 10 test specs and fixtures, centralize payload construction inside a factory module (e.g., `utils/bookingDataFactory.js`).
- **Maintainability:** When an API schema adds or renames a required field, updating **1 factory function** fixes every test and fixture at once.
- **Safe Overrides (Nested Merging):** Accepting `overrides = {}` and merging nested objects explicitly (`bookingdates: { ...base.bookingdates, ...overrides.bookingdates }`) lets positive, negative, and boundary tests share one builder without shallow-spread data loss.

---

## 14. Phase 5: Centralized Schemas & Custom Assertion Helpers

### Key Concepts (Theory — 20%)
- **Centralized Schemas (`schemas/*.schema.json`):** Store JSON Schema contracts in dedicated `.json` files rather than duplicating schema definitions inside test files.
- **Custom Assertion Helpers (`utils/apiAssertions.js`):** Wrap repeated contract, header, and SLA checks (`assertValidSchema`, `assertJsonContentType`, `assertResponseTime`) into reusable functions with clear failure messages.
- **Single Shared Ajv Instance:** Instantiate `const ajv = new Ajv({ allErrors: true })` once at module level in the helper rather than creating a new Ajv instance inside every test.

---

## 15. Phase 5: Base API Client, Structured Logging & Error Handling

### Key Concepts (Theory — 20%)
- **Base API Client (`api/BaseApiClient.js`):** A shared parent class (`BookingClient extends BaseApiClient`) providing one `sendRequest(method, url, options)` wrapper around `this.request.fetch(...)`.
- **Automatic Telemetry & Diagnostics:** Every HTTP call automatically records latency (`performance.now()`), logs `[API] METHOD /url -> STATUS (XXms)`, and logs error bodies (`!response.ok()`) safely with `await response.text()` without cluttering test files.
- **Security Rule in Logging:** Never log passwords, API keys, `Authorization` headers, or `Cookie` tokens to CI console output.
- **Safe Body Reads in Playwright:** `APIResponse.text()` / `.json()` caches the response buffer in Playwright, so logging `await response.text()` inside `BaseApiClient` on errors still lets the calling test read `await res.text()` or `await res.json()`.

---

## 16. Phase 6: CI/CD & GitHub Actions for Playwright API Suites

### Key Concepts (Theory — 20%)
- **Automated Triggers:** `push`, `pull_request`, and `workflow_dispatch` (manual trigger from GitHub UI) run tests on clean `ubuntu-latest` Linux containers.
- **Deterministic Installs (`npm ci`):** Installs exact locked versions from `package-lock.json` (faster and reproducible compared to `npm install`).
- **CI Secrets & Environment Variables:** Because `.env` is gitignored, store credentials in **GitHub Secrets** (auto-masked in logs) and non-secret URLs in **GitHub Variables**, injecting them via `env:` on the test step.
- **API-Specific CI Optimization:** Pure API suites (`APIRequestContext`) do **not** need `npx playwright install --with-deps` (saves 2–3 minutes of browser downloads per run).
- **CI Guardrails & Artifacts:** `forbidOnly: !!process.env.CI` blocks accidental `test.only()`, and `actions/upload-artifact` saves `playwright-report/` (`if: !cancelled()`) and `test-results/` (`if: failure()`) for debugging.

---

## 17. Phase 7: Advanced SDET – Hybrid API + UI Integration Testing

### Key Concepts (Theory — 20%)
- **Why Hybrid API + UI Testing Matters:**
  - Pure UI tests are slow and brittle when logging in through forms and clicking through 5 screens just to seed test data.
  - **SDET Pattern:** Use Playwright's `APIRequestContext` (via `apiFixtures`) to **seed/authenticate state in milliseconds**, verify UI rendering/behavior in `{ page }`, intercept/assert live browser network calls (`page.waitForResponse()`, `page.route()`), and clean up via API teardown (`finally`).
- **Two Core Playwright Hybrid Techniques:**
  1. **API Seeding + UI Verification + API Cleanup:** Create data via API (`bookingApi.createBooking()`), navigate/assert in UI, delete via API.
  2. **API Auth Injection (`storageState` / Cookies):** Log in via `POST /auth` once, inject cookies/tokens into `context.addCookies()` or `localStorage`, and open authenticated pages instantly without touching the login form.
  3. **Network Interception (`page.route` & `waitForResponse`):** Assert the UI sends the expected API payload, or mock `500` / slow responses to verify UI error states deterministically.

---

## 18. Phase 7: AI-Assisted Test Failure Analysis (Playwright JSON Reporter)

### Key Concepts (Theory — 20%)
- **Structured Test Output:** Configure Playwright's `json` reporter (`['json', { outputFile: 'test-results/results.json' }]`) alongside `'html'` so CI scripts can inspect failures programmatically.
- **Automated Triage Pipeline:**
  1. Parse `results.json` (`suites -> specs -> tests -> results`), filtering failed/timed-out runs.
  2. Extract failing test title, error message, stack trace, and `[API]` / `[API ERROR]` logs.
  3. Classify failures deterministically (e.g., `Backend 5xx`, `Schema Contract Violation`, `Auth Failure`, `Timeout/Flake`, `Assertion Mismatch`) and optionally send a redacted prompt to an LLM (like Gemini API) for PR summaries.
- **Security & Quality Guardrail:** Never send API keys, auth tokens, or PII in LLM triage prompts, and never let AI auto-pass failing tests—AI **explains** failures, humans/assertions **gate** quality.

---

## 19. Phase 7: Microservices & Consumer-Driven Contract Testing

### Key Concepts (Theory — 20%)
- **Microservices Testing Challenge:** Services deploy independently (`Order Service` -> `User Service`). Full E2E environments with 20 running services are slow and brittle; pure mocks can drift out of sync with real APIs (**Mock Drift**).
- **Consumer-Driven Contract Testing (e.g., Pact):**
  1. **Consumer** (frontend or calling service) defines the exact requests it sends and response fields/types it relies on, generating a **Contract (`pact.json`)** uploaded to a **Pact Broker**.
  2. **Provider** (API service) replays that contract against its real endpoints in CI (`can-i-deploy?`)—catching breaking changes (renamed/removed keys, type changes) in seconds *before* staging deployment.
- **Schema (`Ajv`) vs Contract (`Pact`) vs E2E:**
  - **Ajv Schema:** Verifies a response matches a static schema you wrote inside your test repo.
  - **Contract (Pact):** Verifies **both** Consumer expectations and Provider implementation stay in sync across separate repos/teams.
  - **E2E Integration:** Verifies real multi-service workflows, DB persistence, and business rules together.

---

## 20. Phase 7: Database Validation in API Automation

### Key Concepts (Theory — 20%)
- **Why DB Validation Complements API Tests:**
  - Catches **silent persistence bugs** (API returns `200`/`204` from memory/cache while DB write/delete failed).
  - Verifies **hidden columns** omitted from JSON responses (`password_hash`, `deleted_at`, `created_at`, audit fields, foreign-key rows).
  - Checks **data transformations** (rounding/decimal precision, UTC timestamps, hashed passwords—never plaintext!).
- **Best Practices in Playwright:**
  - Keep DB connection strings in `.env` / CI Secrets.
  - Always use **parameterized queries** (`pool.query('SELECT * FROM users WHERE id = $1', [id])`), never string interpolation.
  - Close DB pools cleanly in worker teardown (`await pool.end()`).

---

## 21. Phase 7: API Security Testing Fundamentals (OWASP API Top 10)

### Key Concepts (Theory — 20%)
- **BOLA / IDOR (Broken Object Level Authorization — #1 API Vulnerability):** User B (with a valid token) accesses/modifies/deletes User A's resource ID -> must return **`403 Forbidden`** (or `404`), never `200`.
- **Broken Authentication:** Missing, expired, or tampered tokens must return **`401 Unauthorized`**, never `500`.
- **Mass Assignment:** Sending privileged fields during creation/update (e.g., `role: "admin"`, `isVerified: true`) must be ignored or rejected (`400`).
- **Excessive Data Exposure & Rate Limiting:** Never leak `passwordHash`, stack traces, or `x-powered-by`; burst auth attempts should trigger **`429 Too Many Requests`**.

---

## 22. Phase 7: Performance Testing Fundamentals (`k6` & SLAs)

### Key Concepts (Theory — 20%)
- **Playwright vs k6/JMeter:** Playwright tests functional flows (1–4 workers); **k6** simulates hundreds/thousands of concurrent **Virtual Users (VUs)** to measure throughput (`RPS`), error rates, and latency percentiles.
- **Core Performance Test Types:**
  - **Smoke:** 1–5 VUs briefly (script sanity check).
  - **Load:** Normal/peak expected traffic to verify SLAs.
  - **Stress:** Ramp past peak to find the **breaking point** & recovery behavior.
  - **Spike:** Sudden traffic surge (flash sale) to test autoscaling/rate limits.
  - **Soak (Endurance):** Moderate load for hours to catch **memory or DB connection leaks**.
- **`p95` / `p99` vs Average (`avg`):** Averages hide slow tail outliers. `p95 < 300ms` guarantees 95% of requests complete under 300ms.

---

## 23. Phase 7: Docker Fundamentals & Scalable Test Architecture

### Key Concepts (Theory — 20%)
- **Image vs Container vs `docker-compose`:**
  - **Image:** Immutable blueprint (base OS/Node + dependencies + code).
  - **Container:** Isolated running instance of an image.
  - **`docker-compose.yml`:** Orchestrates multiple containers together (`api` + `postgres` + `playwright-tests`) over an internal network.
- **Why SDETs Use Docker:** Eliminates *"works on my machine"* drift, runs isolated app + DB environments in CI, and scales parallel test shards cleanly.
- **`Dockerfile` Best Practices:**
  - Copy `package*.json` and run `npm ci` **before** `COPY . .` (leverages Docker layer caching).
  - Use **`.dockerignore`** to exclude `.env` (never bake secrets into images!), `node_modules`, `.git`, and report folders.
  - Use `node:22-alpine` for lightweight API-only suites, or `mcr.microsoft.com/playwright` when browser engines are required.

---

## 24. Code Review Takeaways So Far
- Keep test payloads modular (avoid duplicating full inline JSON objects across multiple tests).
- Store `const status = apiresponse.status();` once instead of calling `.status()` repeatedly.
- Write descriptive test names that explain *what* scenario and outcome are being verified.
- Avoid mixing `require()` and `import` in the same file.
- Avoid fragile `JSON.stringify` string-replacement templating (`stringFormat`) when generated data may contain quotes or special characters.
