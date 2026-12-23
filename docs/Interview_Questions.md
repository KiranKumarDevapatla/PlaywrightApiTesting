# SDET & Playwright API Automation Interview Questions Log

This document tracks interview and engineering questions focused on **API testing with Playwright & JavaScript**, along with evaluations, scores, and interview-ready answers.

---

## Topic: `POST` Requests, Dynamic Data & Assertions in Playwright

### Q1. Circular Assertions & Time-Dependent Flakiness *(Completed)*
**Question:**  
In a Playwright API test generating dynamic dates with `DateTime.now().toFormat('yyyy-mm-dd')` (`mm` = minutes instead of `MM` = months), why can the test still pass green even when generating an invalid date format?

**Interview-Ready Answer:**
1. **Circular ("Echo") Assertion:** When a test asserts `expect(responseBody.checkin).toBe(checkin)` against the same unvalidated variable it sent, it only verifies that the server echoed the input—it never validates that the value itself matches a valid format (`YYYY-MM-DD`).
2. **Time-Dependent Flakiness:** Because `mm` evaluates to minutes (`00`–`59`), running the Playwright test during minutes `01`–`12` produces a valid-looking month (e.g., `2026-08-10`), so the API accepts and echoes it. Running the same test during minutes `13`–`59` (e.g., `2026-44-10`) sends an invalid month, making test results depend on the clock.

---

### Q2. HTTP Status Codes (`4xx` vs `5xx`) & Loose Assertions in Playwright *(Completed)*
**Question:**  
Suppose a negative `request.post()` test in Playwright omits a required field, receives **`500 Internal Server Error`**, and passes because the test asserted `expect(response.status()).toBeGreaterThanOrEqual(400)`.

In a real-world project:
1. What exact status code should a well-designed REST API return instead?
2. Why is `500` a problem here?
3. Why is asserting `>= 400` risky in an automated Playwright regression suite?

**Your Score:** **6 / 10**  
**Feedback:** Good instinct on why `>= 400` is risky (mentioning `401` and treating `400` and `500` as identical). Missed explicitly naming `400 Bad Request` (or `422`), and phrased `500` as "invalid backend request" rather than an unhandled server exception caused by missing input validation.

**Interview-Ready Answer:**
1. **Expected Status Code:** `400 Bad Request` (or `422 Unprocessable Entity`, depending on the API contract) with a clear validation error message identifying the missing field.
2. **Why `500` is a Problem:** `500 Internal Server Error` indicates an **unhandled server-side crash/exception**—not a clean client-input rejection. It means the backend failed to validate the payload before running business logic, which is a backend defect and triggers server-error alerts in production.
3. **Why `>= 400` is Risky in Playwright:** It creates **false positives**. `expect(status).toBeGreaterThanOrEqual(400)` passes for `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `500 Internal Server Error`, or `503 Service Unavailable`. If the endpoint URL breaks, auth expires, or the server crashes, the Playwright test still turns green and hides real bugs. Always assert the **exact expected status code** (e.g. `expect(response.status()).toBe(400)`).

---

## Topic: `GET` Requests, API Chaining & Test Isolation in Playwright

### Q3. Path Parameters vs Query Parameters & Test Isolation *(Completed)*
**Question:**  
In Playwright API testing:
1. When should an endpoint use a **path parameter** vs a **query parameter**, and how do you pass query parameters cleanly in Playwright's `request.get()`?
2. Why is hardcoding `await request.get("/resources/1")` considered a bad practice in automated regression suites, and how do you solve it?

**Your Score:** **7.5 / 10**  
**Feedback:** Part 1 is spot-on—you clearly distinguished path vs query parameters and gave the exact Playwright `params` object syntax. On Part 2, you named the right risks (data/environment dependency, poor scalability, false failures), but missed explaining **how to solve it** (dynamic resource creation + API chaining) and illustrating *why* those dependencies break parallel/CI runs.

**Interview-Ready Answer:**
1. **Path vs Query Parameters in Playwright:**
   - **Path parameter** (`/resources/123`): Identifies a specific resource.
   - **Query parameter** (`/resources?role=admin&page=2`): Filters, searches, sorts, or paginates a collection. In Playwright, pass them cleanly via `{ params: { role: 'admin', page: 2 } }` so Playwright handles URL encoding automatically.
2. **Why Hardcoding `/resources/1` Fails & How to Solve It:**
   - **Why it's bad:** Record `1` may not exist across environments (Dev vs QA vs Staging), or another parallel test/user may update or delete it, causing **flaky failures** and **test coupling**.
   - **Solution (Test Isolation via API Chaining):** Create a fresh test resource with `request.post()`, capture its dynamic ID from the response, pass it to `request.get(\`/resources/${id}\`)`, and clean it up afterward. Each test owns its own data.

---

## Topic: Authentication, `PUT` & Idempotency in Playwright

### Q4. `PUT` Semantics, Idempotency & Auth Testing *(Completed)*
**Question:**  
In Playwright API testing, suppose a protected resource endpoint requires authentication:
1. Why must `PUT` send the complete resource payload, and what does it mean that `PUT` is **idempotent** (compared to `POST`)?
2. If you send a `PUT` request without a token (or with an invalid token), what status code(s) should you assert, and how does Playwright handle sending auth headers per request?

**Your Score:** **5.5 / 10**  
**Feedback:** Your explanation of idempotency (`PUT` vs `POST`) is clear and accurate. However: (1) you confused **`404`** (*Not Found*) with **`401`** (*Unauthorized*) / **`403`** (*Forbidden*); (2) you missed explaining *why* `PUT` requires the full payload (full resource replacement); and (3) you skipped explaining *how* Playwright attaches auth headers in `request.put()`.

**Interview-Ready Answer:**
1. **`PUT` Full Payload & Idempotency:**
   - `PUT` replaces the **entire resource** at `/resources/:id`. Any omitted fields may be overwritten as `null`/default or rejected with `400 Bad Request`.
   - **Idempotent** means executing the exact same `PUT` request 1 time or 5 times results in the **exact same server state** (unlike `POST`, which creates 5 separate resources).
2. **Auth Error Status Codes & Playwright Headers:**
   - Missing or invalid credentials/token should return **`401 Unauthorized`** (and **`403 Forbidden`** when authenticated but lacking permission—note some APIs like Restful Booker return `403` directly). `404` means *Not Found*, never Unauthorized.
   - In Playwright, attach auth headers per request via the `headers` option:
     ```js
     await request.put(`/resources/${id}`, {
       headers: { Authorization: `Bearer ${token}` }, // or Cookie: `token=${token}`
       data: updatedPayload,
     });
     ```
     Or set shared defaults globally via `extraHTTPHeaders` in `playwright.config.js` / `request.newContext()`.

---

## Topic: `PATCH` Partial Updates & Playwright Matchers

### Q5. `PUT` vs `PATCH` & `.toEqual()` vs `.toMatchObject()` *(Completed)*
**Question:**  
In Playwright API testing:
1. What is the difference between **`PUT`** and **`PATCH`** in terms of request payload, idempotency, and what you must validate in your assertions?
2. When a `PATCH` response returns extra server-generated keys (like `id` and `updatedAt`) that were not in your input payload, why would you choose `.toMatchObject()` instead of `.toEqual()`?

**Your Score:** **8 / 10**  
**Feedback:** Strong explanation with concrete examples for `PUT` vs `PATCH` payloads, idempotency, and `.toMatchObject()` vs `.toEqual()`. Two small improvements: (1) don't forget to state what you must **assert** in Playwright for `PATCH` (both updated fields AND unchanged fields); (2) include a concrete non-idempotent `PATCH` example like `{ incrementBalance: 10 }` instead of just saying "changes state every time."

**Interview-Ready Answer:**
1. **`PUT` vs `PATCH`:**
   - **Payload:** `PUT` replaces the **entire** resource (must send all required fields). `PATCH` updates **only the sent fields**.
   - **Idempotency:** `PUT` is **always idempotent**. `PATCH` is **not guaranteed to be idempotent**—setting a static value (`{ name: "Alice" }`) is idempotent, while relative operations (`{ incrementBalance: 10 }`) change state on every request.
   - **Playwright Assertions:** For `PUT`, assert the full replaced object. For `PATCH`, assert **both** that the patched fields updated **and** that all untouched fields remained equal to their original values.
2. **`.toMatchObject()` vs `.toEqual()`:**
   - `.toEqual()` requires an exact 1-to-1 key match and fails if the response includes extra server-generated fields (`id`, `updatedAt`). `.toMatchObject()` checks that all expected properties match while ignoring extra fields, making it ideal for validating subsets.

---

## Topic: `DELETE`, `204` Responses & Parallel Test Isolation in Playwright

### Q6. `DELETE` Verification, `204 No Content` & Test Independence *(Completed)*
**Question:**  
Suppose you are designing a Playwright API test suite that runs with `fullyParallel: true`:
1. Why is sharing a variable like `let createdId` between a `POST` test and a `DELETE` test broken in Playwright, and what happens if `DELETE` returns `204 No Content` and your test calls `await res.json()`?
2. After sending `DELETE /resources/${id}`, why isn't checking `res.status()` enough—what follow-up step should you run to prove deletion worked?

**Your Score:** **6.5 / 10**  
**Feedback:** Great explanation of Playwright worker memory isolation, single-test independence, and `204 No Content` having no response body. Missed naming the `SyntaxError` thrown by `.json()` on `204`, and skipped **Part 2** (chaining a follow-up `GET` expecting `404` to prove deletion in persistence).

**Interview-Ready Answer:**
1. **Worker Isolation & `204 No Content`:**
   - With `fullyParallel: true`, Playwright runs tests in separate worker processes, each with its own JS memory. A variable set in one test is `undefined` in another (and fails if you run the `DELETE` test alone). Each test must create and manage its own data.
   - `204 No Content` returns an empty body (`0` bytes). Calling `await res.json()` throws `SyntaxError: Unexpected end of JSON input`. Only assert `res.status()` (or check `(await res.text()).length === 0`).
2. **Proving Deletion Worked:**
   - A `DELETE` status code alone doesn't prove the database record was actually removed (a buggy handler could return `200`/`204` while failing to delete). Always follow up with `GET /resources/${id}` and assert **`404 Not Found`**.

---

## Topic: JSON Schema Validation & API Contracts in Playwright (Phase 3)

### Q7. JSON Schema Validation, `additionalProperties` & Ajv Debugging *(Completed)*
**Question:**  
In an SDET interview on Playwright API automation:
1. Why is **JSON Schema validation** important even if your test already asserts specific field values (like `expect(body.name).toBe("Alice")`)?
2. When writing a schema for Ajv, what changes when you set `additionalProperties: false` vs omitting it, and why do we pass `{ allErrors: true }` to `new Ajv(...)`?

**Your Score:** **6.5 / 10**  
**Feedback:** Part 2 is 100% accurate—you nailed `additionalProperties: false` (blocks unlisted properties, whereas omitting it allows them by default) and `{ allErrors: true }` (collects all errors instead of stopping at the first). On Part 1, remember that schema validation **complements** value assertions rather than replacing them: schemas enforce **structure and data types**, while value assertions verify **business correctness**.

**Interview-Ready Answer:**
1. **Why JSON Schema Validation Matters:**
   - **Complements value assertions:** Value assertions (`expect(body.name).toBe("Alice")`) check business values, while schema validation enforces **contract & type safety** (catching type regressions like `"28"` vs `28`, missing required fields, or leaked extra fields).
   - **Handles dynamic data:** For unpredictable values (`id`, `token`, timestamps, or large arrays), you cannot hardcode values—schema validation verifies structure and types regardless of dynamic data.
2. **`additionalProperties: false` & `{ allErrors: true }`:**
   - By default, JSON Schema allows extra unknown properties. Setting `additionalProperties: false` fails validation if any unlisted field appears in the response.
   - `{ allErrors: true }` tells Ajv to collect **every** schema violation in `validate.errors` instead of stopping on the first failure, making CI debugging much faster.

---

## Topic: Boundary-Value & Data-Driven Testing in Playwright (Phase 3)

### Q8. Boundary-Value Analysis, Factory Functions & Data-Driven Loops *(Completed)*
**Question:**  
In Playwright API automation:
1. Give 3 concrete **boundary-value test cases** you would write for an API endpoint accepting a numeric `price`, a string `username`, and `startDate`/`endDate`.
2. When building data-driven tests in Playwright, why should your base payload be a **factory function** (`buildBasePayload()`) instead of a shared `const basePayload = { ... }`, and what risk does shallow spreading (`{ ...base, ...override }`) cause on nested objects?

**Your Score:** **9 / 10**  
**Feedback:** Excellent, textbook BVA coverage (`min - 1`, `min`, `max`, `max + 1`, past/same-day/reversed dates with exact `400` vs `201` expectations), and crisp explanation of factory functions (fresh per-test isolation) and shallow spread replacing nested objects. Adding the 1-line nested-spread fix makes it a 10/10 answer.

**Interview-Ready Answer:**
1. **Concrete Boundary Cases:**
   - **`price` (> 0):** `-1` or `0` -> `400`; `1` -> `201`.
   - **`username` (3–20 chars):** `2` chars (`"AB"`) -> `400`; `3` chars -> `201`; `20` chars -> `201`; `21` chars -> `400`.
   - **`startDate` / `endDate`:** `startDate < today` -> `400`; `endDate <= startDate` -> `400`; `endDate > startDate` (within max range) -> `201`.
2. **Factory Functions & Shallow Spread:**
   - A **factory function** (`buildBasePayload()`) creates a brand-new object and fresh dynamic `faker` values per test, preventing shared-state mutation across parallel tests.
   - `{ ...base, ...override }` is a **shallow merge** (1 level deep). If `override` passes a partial nested object (`{ address: { city: "" } }`), it replaces the whole `address` object and wipes sibling fields (`zip`). Fix by spreading nested keys explicitly: `address: { ...base.address, ...override.address }`.

---

## Topic: Response Time (SLA) & HTTP Headers in Playwright (Phase 3)

### Q9. Response Time Measurement, Monotonic Clocks & Caching Headers *(Completed)*
**Question:**  
In an SDET technical interview:
1. How do you measure an API's response time accurately in Playwright, and why is `performance.now()` preferred over `Date.now()`?
2. Why would a sensitive endpoint (like `/auth/login` or `/users/me`) return `Cache-Control: no-store`, and what is the difference between using Playwright for response-time assertions vs using a tool like k6 or JMeter?

**Your Score:** **7.5 / 10**  
**Feedback:** Accurate understanding across all parts—monotonic clock vs wall clock, preventing cached PII/tokens with `no-store`, and functional latency SLAs vs load testing. To push this to 9–10/10 in live interviews: (1) explain in your own words rather than repeating notes verbatim, (2) explicitly mention wrapping *only* `await request.<method>()` before `.json()`, and (3) mention concurrency / virtual users / p95-p99 metrics when describing k6/JMeter.

**Interview-Ready Answer:**
1. **Measuring Latency in Playwright:** Wrap only the `await request.<method>()` call (before `.json()`) with `performance.now()`. `performance.now()` uses a monotonic high-resolution timer immune to OS clock jumps, whereas `Date.now()` relies on wall-clock time and 1ms granularity.
2. **`Cache-Control: no-store` & Playwright vs k6/JMeter:**
   - Sensitive endpoints return `Cache-Control: no-store` so browsers, shared devices, and proxy caches never persist tokens, PII, or financial responses after logout.
   - Playwright verifies **single-request functional latency smoke SLAs** in CI, whereas k6/JMeter simulate **thousands of concurrent virtual users** to measure throughput, p95/p99 latency under stress, and server breaking points.

---

## Topic: Environment Configuration & Playwright API Project (Phase 4)

### Q10. `.env` Secrets, `.env.example` & CI Configuration *(Completed)*
**Question:**  
In a Playwright API automation framework:
1. How should you manage environment-specific URLs and credentials across **Local (`Dev`/`QA`)** vs **GitHub Actions CI** without leaking secrets into Git?
2. Why should `.env` values like `ENABLE_RETRIES=false` never be checked with `if (process.env.ENABLE_RETRIES)`, and why is configuring a dedicated `{ name: 'api' }` project in `playwright.config.js` better than keeping `chromium`/`firefox`/`webkit` for API tests?

**Your Score:** **8.5 / 10**  
**Feedback:** Strong explanation of `.env.example`, GitHub CI secrets, string truthiness (`"false"` is truthy), and avoiding 3x browser runs for HTTP-only `request` tests. Only missing piece on Part 1: explicitly state that actual local values live in a **gitignored `.env` file** (or `.env.dev`/`.env.qa` per environment).

**Interview-Ready Answer:**
1. **Secrets Across Local vs CI:**
   - Store actual local URLs/credentials in a **`.env` file added to `.gitignore`** (or switch `.env.dev` / `.env.qa` via an `ENV` flag), and commit only a placeholder **`.env.example`** with dummy values so teammates know required keys.
   - In GitHub Actions CI, inject real values via **GitHub Secrets / Environment Variables**—never commit secrets to source control.
2. **`.env` String Truthiness & Dedicated `api` Project:**
   - `process.env` stores every variable as a **string**, so `"false"` is non-empty and truthy—compare explicitly (`=== "true"`).
   - Playwright's `request` fixture executes direct HTTP calls without launching browser engines; keeping `chromium`/`firefox`/`webkit` runs every API test 3 times for zero extra coverage. A single `{ name: 'api' }` project runs API tests cleanly once.

---

## Topic: `APIRequestContext` & Reusable API Clients (Phase 4)

### Q11. `APIRequestContext` vs `request.newContext()` & Service Client Design *(Completed)*
**Question:**  
In a Playwright API automation framework:
1. What is the difference between using the built-in `{ request }` fixture vs calling `playwrightRequest.newContext()`, and when would you need `newContext()`?
2. Why should an API Client class (like `UserClient` or `BookingClient`) return the raw `APIResponse` instead of putting `expect(...)` assertions or `.json()` parsing inside its methods?

**Your Score:** **9 / 10**  
**Feedback:** Outstanding Part 2 answer—clean separation of concerns, enabling positive and negative test reuse, and allowing independent validation of status codes, headers, and bodies. (For Part 1, practice stating it in your own words rather than verbatim from notes; also note that avoiding `.json()` in the client prevents crashes on `204` or plain-text errors.)

**Interview-Ready Answer:**
1. **`{ request }` Fixture vs `playwrightRequest.newContext()`:**
   - The `{ request }` fixture auto-creates one isolated `APIRequestContext` per test (inheriting `baseURL` and config headers) and disposes it automatically after the test finishes.
   - Use `playwrightRequest.newContext()` manually when you need **multiple independent sessions** in one test (e.g., Admin vs regular user) or requests inside `beforeAll`—and always call `await context.dispose()` afterward.
2. **Returning Raw `APIResponse` from API Clients:**
   - An API Client should handle only HTTP execution (URLs, headers, payloads) and return `APIResponse`. Keeping assertions in spec files lets both positive (`200`) and negative (`400`/`404`) tests reuse the same client methods, and avoids `.json()` parsing crashes on `204 No Content` or plain-text errors.

---

## Topic: Custom Playwright API Fixtures & Scopes (Phase 4)

### Q12. Playwright Fixtures vs `beforeEach`/`afterEach`, Scopes & Auto-Teardown *(Completed)*
**Question:**  
In a senior SDET interview on Playwright framework design:
1. Why are Playwright **custom fixtures (`test.extend()`)** generally preferred over `beforeEach` / `afterEach` hooks for API setup, auth tokens, and cleanup?
2. What is the difference between a **`test`-scoped** fixture and a **`worker`-scoped** fixture, and why must `await use(...)` be wrapped in `try / finally` for teardown?

**Your Score:** **9.5 / 10**  
**Feedback:** Crisp, accurate, and complete—covered reusability, lazy execution, dependency injection, `test` vs `worker` scope rules, and `try / finally` guaranteed cleanup. For a 10/10 polish, explicitly contrast that `beforeEach`/`afterEach` hooks are locked to a single file and require shared mutable `let` variables, and give a concrete worker-scope example (e.g., sharing a read-only `authToken` per worker).

**Interview-Ready Answer:**
1. **Fixtures vs `beforeEach` / `afterEach`:**
   - Hooks (`beforeEach`/`afterEach`) run unconditionally for every test in one file, require shared mutable `let` variables, and cannot be reused across files.
   - Custom fixtures (`test.extend()`) execute **lazily** (only for tests that request them), manage dependencies automatically, encapsulate setup + teardown together, and are reusable across the entire framework.
2. **Test vs Worker Scope & `try / finally`:**
   - **`test` scope (default):** Runs fresh per test for full isolation.
   - **`worker` scope (`{ scope: 'worker' }`):** Runs once per parallel worker process and is shared by tests on that worker (e.g., shared `authToken` or DB pool); cannot depend on `test`-scoped fixtures like `{ request }`.
   - `await use(value)` pauses the fixture while the test executes; wrapping it in `try / finally` guarantees teardown runs even when an assertion inside the test throws an error.

---

## Topic: Centralized Test Data Factory & Maintainability (Phase 5)

### Q13. Centralized Test Data Builders & Immutability *(Completed)*
**Question:**  
In an enterprise Playwright API framework:
1. Why is a **centralized test-data factory** (`buildBookingPayload(overrides = {})`) better than storing static `.json` payload files or repeating `faker` objects inside every test spec?
2. How do you support **both** valid overrides (nested fields) and negative "missing-field" tests from the same centralized factory without mutating shared data?

**Your Score:** **8.5 / 10**  
**Feedback:** Great explanation of fresh dynamic data preventing parallel collisions, single-point schema maintenance, creating a fresh base object per call, and deep-merging nested overrides. Only missing piece: explicitly explain how to handle **missing-field** negative tests cleanly (e.g., `const payload = buildPayload(); delete payload.email;` on the newly returned copy—safe because each call produces an independent object).

**Interview-Ready Answer:**
1. **Why Centralized Factories Beat Static JSON & Inline Faker:**
   - Generates fresh unique data per test (preventing parallel test data collisions), removes duplicated setup across specs, and centralizes schema updates in **one** function.
2. **Supporting Nested Overrides & Missing Fields Safely:**
   - Build a brand-new base object inside the factory function on every call so no shared reference exists, and deep-merge (or explicitly spread) nested objects.
   - For missing-field negative tests, grab a fresh copy from the factory and delete the target key (`const payload = buildPayload(); delete payload.email;`)—completely safe because the returned object is isolated to that single test.

---

## Topic: Centralized Schemas & Custom Assertions (Phase 5)

### Q14. Custom Assertions, Ajv Reuse & Async Helper Pitfalls *(Completed)*
**Question:**  
In a Playwright API automation framework:
1. Why should JSON schemas live in `schemas/*.schema.json` with a shared `Ajv` instance inside a custom assertion module instead of defining `new Ajv()` and schemas inside each test file?
2. What is the risk of writing an `async` custom assertion helper (like `async assertValidSchema(res, schema)`) and forgetting `await` when calling it inside a Playwright test?

**Your Score:** **9.5 / 10**  
**Feedback:** Razor-sharp, concise answer—hit schema compilation overhead, decoupling contracts from test logic, floating Promises, and premature test completion (false pass). Tiny 10/10 polish: mention consistent error formatting across tests and `UnhandledPromiseRejection` polluting later tests.

**Interview-Ready Answer:**
1. **Centralized Schemas & Shared `Ajv`:**
   - Compiling schemas with a single shared `Ajv` instance avoids repeated setup overhead, eliminates schema duplication, decouples contract definitions from test logic, and provides uniform `validate.errors` formatting across all specs.
2. **Unawaited `async` Assertion Risk:**
   - Calling an `async` helper without `await` creates a **floating Promise**. Playwright finishes the test and marks it **passed** before validation settles; any later failure triggers an `UnhandledPromiseRejection`, creating false positives and flaky race conditions.

---

## Topic: Base API Client, Logging & Error Handling (Phase 5)

### Q15. Framework Architecture, Safe Logging & Cross-Platform CI *(Completed)*
**Question:**  
Imagine an interviewer asks you to explain the API framework you built (`BaseApiClient`, `BookingClient`, `apiFixtures`, `bookingDataFactory`, `apiAssertions`, `schemas/`):
1. Why is `BaseApiClient.sendRequest()` designed to **log** non-2xx errors and **return `response`** instead of throwing an error, and what must you **never** log in CI?
2. Why can an import typo like `./BookingApiClient` vs `BookingapiClient.js` pass on Windows locally and crash in GitHub Actions CI?

**Your Score:** **7 / 10**  
**Feedback:** Right core idea on Part 1 (supporting negative scenarios) and accurate Windows vs Linux explanation on Part 2. However, Part 1 was too brief—you didn't mention inspecting error status/bodies/headers in tests, and you skipped answering **what never to log in CI** (passwords, tokens, `Authorization`/`Cookie` headers, PII). Also practice answering Part 2 in your own words.

**Interview-Ready Answer:**
1. **Returning `response` & Safe CI Logging:**
   - Throwing on non-2xx inside `BaseApiClient` prevents negative tests (`400`/`401`/`404`) from reusing the client and hides error bodies/headers from assertions. Logging the status + error text safely and always returning `response` lets each test assert the expected outcome.
   - **Never log** passwords, API keys, `Authorization` / `Cookie` tokens, or sensitive PII in CI logs because logs are persisted as build artifacts.
2. **Windows vs Linux Case-Sensitivity:**
   - Windows NTFS is case-insensitive, so `./BookingApiClient` matches `BookingapiClient.js`. GitHub Actions runs on Ubuntu Linux, which has a case-sensitive filesystem, causing `Cannot find module` crashes in CI.

---

## Topic: CI/CD & GitHub Actions (Phase 6)

### Q16. GitHub Actions CI, `npm ci`, Secrets & Failure Debugging *(Completed)*
**Question:**  
In an SDET interview on CI/CD with Playwright:
1. Why is `npm ci` preferred over `npm install` in GitHub Actions, and why can an API-only Playwright suite skip `npx playwright install --with-deps`?
2. How do you pass secrets safely in GitHub Actions without `.env`, and what happens if a test fails in CI when your upload-artifact step has no `if:` condition?

**Your Score:** **9 / 10**  
**Feedback:** Crisp, accurate answers across all four parts—deterministic `package-lock.json` installs, `APIRequestContext` needing no browsers, GitHub Secrets/Variables, and default step-skipping on non-zero exit codes. One minor polish: mention mapping `${{ secrets.* }}` into `env:` on the test step and that GitHub masks secret values automatically in logs.

**Interview-Ready Answer:**
1. **`npm ci` & Skipping Browser Installs:**
   - `npm ci` performs a clean, deterministic install strictly from `package-lock.json` (preventing version drift and accidental lockfile updates).
   - API-only suites use `APIRequestContext` for direct HTTP calls and never launch Chromium/Firefox/WebKit, so skipping `npx playwright install --with-deps` saves minutes per CI run.
2. **CI Secrets & Artifact Upload Behavior:**
   - Store credentials in **GitHub Repository Secrets** (auto-masked in logs) and non-secret config in **Variables**, then inject them into the test step's `env:` block.
   - Without `if: ${{ !cancelled() }}` (or `if: always()`), a failing test causes `npx playwright test` to exit non-zero, and GitHub Actions skips the subsequent `upload-artifact` step—hiding the report when you need it most.

---

## Topic: Hybrid API + UI Integration Testing (Phase 7)

### Q17. Hybrid API Seeding, Auth Injection & Network Interception *(Completed)*
**Question:**  
In a Senior SDET interview on Playwright E2E + API testing:
1. Why should an automated E2E suite use **API calls** (`APIRequestContext`) for login and test-data seeding instead of clicking through the UI before every test?
2. What is the difference between `page.waitForResponse(...)` and `page.route(...)`, and why must `page.waitForResponse(...)` be started **before** (or inside `Promise.all` with) `.click()`?

**Your Score:** **7.5 / 10**  
**Feedback:** Accurate on Part 1 (speed, stability, decoupled preconditions) and good core contrast on Part 2. Two small polish points: (1) `page.route()` can intercept, fulfill (mock `200` or `500`), abort, or modify any request—not only failures; (2) you skipped explaining *why* `waitForResponse()` must start before `.click()` (avoiding a race condition if the response returns before the listener attaches).

**Interview-Ready Answer:**
1. **API Seeding & Auth Injection:**
   - Logging in and seeding preconditions via `APIRequestContext` runs in milliseconds, reduces browser flakiness, and prevents unrelated UI changes (like a login form refactor) from breaking dozens of downstream E2E tests.
2. **`waitForResponse()` vs `route()` & Race Condition Fix:**
   - `page.waitForResponse()` **observes** a real network response triggered by the browser without altering it. `page.route()` **intercepts** requests so you can mock (`route.fulfill`), block (`route.abort`), or modify them.
   - Start `page.waitForResponse()` **before** `.click()` (typically via `Promise.all([page.waitForResponse(...), button.click()])`) so fast responses that finish during the click aren't missed—avoiding 30s timeouts.

---

## Topic: AI-Assisted Failure Triage & CI Reporting (Phase 7)

### Q18. AI Failure Triage, Security Guardrails & Quality Gates *(Completed)*
**Question:**  
In an **AI Test Automation Engineer / Senior SDET** interview:
1. How would you design an **AI-assisted failure analysis pipeline** in Playwright + GitHub Actions, and why do you emit a `json` report (`results.json`) alongside the `html` report?
2. What **2 guardrails** must you enforce when integrating an LLM (like Gemini) into CI failure triage?

**Your Score:** **9 / 10**  
**Feedback:** Clear, structured end-to-end architecture (GitHub Actions -> HTML + JSON -> Node parser -> secret redaction -> Gemini -> PR review) and nailed both guardrails. Just expand Guardrail #2 in one sentence during interviews (*AI diagnoses failures, never overrides non-zero exit codes or auto-passes tests*).

**Interview-Ready Answer:**
1. **AI Failure Triage Pipeline & Dual Reporters:**
   - GitHub Actions runs Playwright with both `html` (visual debugging, screenshots, traces for humans) and `json` (`results.json`, machine-readable structure for automation).
   - On failure (`if: failure()`), a Node script parses `results.json`, classifies errors, redacts secrets, builds a prompt for Gemini, and posts root-cause suggestions to the PR.
2. **Two Essential Guardrails:**
   - **Security & Privacy:** Strip API keys, passwords, tokens, auth headers, and PII before sending logs to an external LLM.
   - **CI Quality-Gate Integrity:** AI is strictly advisory—it must never override test exit codes (`process.exit(0)`) or auto-pass failed builds.

---

## Topic: Microservices & Consumer-Driven Contract Testing (Phase 7)

### Q19. Mock Drift & Consumer-Driven Contracts (Pact) *(Completed)*
**Question:**  
Why can mocked Playwright UI tests still pass green when a microservice team introduces a breaking field change, and how does Pact catch it before deployment?

**Your Score:** **9.5 / 10**  
**Feedback:** Crisp, accurate explanation of Mock Drift (`page.route()` returning stale fields while real Provider changed) and Consumer-Driven Contract Testing (Consumer publishes expectations to Pact Broker -> Provider CI verifies real endpoints against the contract -> deployment gate blocks breaking versions).

**Interview-Ready Answer:**
1. **Mock Drift:** `page.route()` mocks isolate UI tests from real API changes, so if a provider renames/removes a field (`fullName` -> `name`), mocked tests stay green while production breaks.
2. **Consumer-Driven Contracts (Pact):** The Consumer generates a `pact.json` contract from its expected requests/responses and pushes it to a Pact Broker. The Provider's CI pipeline verifies its real endpoints against that contract (`can-i-deploy?`), blocking breaking changes before staging or production.

---

## Topic: Database Validation in API Testing (Phase 7)

### Q20. Parameterized Queries & Verifying Hashed Secrets in DB *(Completed)*
**Question:**  
Why is string interpolation (`WHERE id = ${id}`) dangerous in DB test helpers, and how do you verify a created user's password in PostgreSQL?

**Your Score:** **9.5 / 10**  
**Feedback:** Spot-on—used parameterized queries (`$1, [id]`) to prevent SQL injection, recognized passwords must never be stored in plaintext, and verified the hash with `await bcrypt.compare(plainPassword, row.password_hash)`.

**Interview-Ready Answer:**
1. Always use **parameterized queries** (`pool.query("SELECT * FROM users WHERE id = $1", [id])`) to prevent SQL injection and keep DB verification read-only.
2. Never assert `password_hash === plainPassword`; passwords must be salted & hashed (e.g., bcrypt/argon2), so verify them using `await bcrypt.compare(plainPassword, row.password_hash)` -> `true`.

---

## Topic: API Security Testing Fundamentals (Phase 7)

### Q21. BOLA/IDOR vs Broken Auth & Multi-User Playwright Testing *(Completed)*
**Question:**  
If User B (`tokenB`) deletes User A's resource `#101` and gets `200 OK`, what vulnerability is that, why did standard auth tests miss it, and how do you test it properly in Playwright?

**Your Score:** **8 / 10**  
**Feedback:** Nailed BOLA/IDOR vs Broken Auth and `[403, 404]`. Two small polish points: (1) `404` is **Not Found** (not Unauthorized—`401` is Unauthorized, `403` is Forbidden); (2) avoid reading static `USER_B_TOKEN` / `USER_A_ORDER_ID` from `.env`—create User A's resource dynamically inside the test, test User B's `DELETE` with separate context/token (`403`/`404`), and verify with User A that `#101` still exists (`200`).

**Interview-Ready Answer:**
1. **BOLA / IDOR (OWASP API #1):** A user with a valid token (`tokenB`) accessing/modifying another user's object ID (`#101`) because the backend failed to check resource ownership (`resource.ownerId === currentUser.id`).
2. **Expected Response & Playwright Structure:** Expect **`403 Forbidden`** or **`404 Not Found`** (returning `404` avoids leaking whether the ID exists). Create the resource dynamically as User A (`contextA`), attempt `GET`/`DELETE` as User B (`contextB`), assert `[403, 404]`, and re-verify via User A that the resource wasn't deleted.

---

## Topic: Performance Testing Fundamentals (Phase 7)

### Q22. `p95` vs `avg`, Cache Distortion & Think Time in `k6` *(Completed)*
**Question:**  
Why is `avg<500` misleading in a `k6` load test, and why is all 50 VUs hitting `GET /orders/1` without `sleep()` flawed?

**Your Score:** **9.5 / 10**  
**Feedback:** Spot-on math proving why `avg` hides tail spikes (`p(95)<500` fixes it), plus clear identification of cache distortion, shared-ID `404` fragility, and missing user think-time without `sleep()`.

**Interview-Ready Answer:**
1. **`p(95)` vs `avg`:** Averages mask slow tail outliers (99 fast requests + 1 ten-second freeze still averages `199ms`). Use percentile thresholds like `p(95)<500` or `p(99)<1000`.
2. **Cache Distortion, Shared Data & `sleep()`:** All 50 VUs requesting `/orders/1` hits warm caches (fake-fast latency) and breaks all VUs if ID `1` is deleted. Vary IDs across iterations and include realistic `sleep()` think-time (unless intentionally testing max raw RPS).

---

## Topic: Docker Fundamentals & Scalable Architecture (Phase 7)

### Q23. Docker Layer Caching, `.dockerignore` & Alpine vs Playwright Images *(Completed)*
**Question:**  
Why should `COPY package*.json ./` + `RUN npm ci` come before `COPY . .`, what happens without `.dockerignore`, and why can `node:22-alpine` fail if a suite includes Playwright browser tests?

**Your Score:** **9 / 10**  
**Feedback:** Excellent grasp of layer caching, `npm ci` vs `npm install`, `musl libc` vs Ubuntu/glibc limitations on Alpine, and `.dockerignore` security leaks. Also explicitly mention that `node_modules` and report artifacts bloat the Docker build context and slow builds (and Windows `node_modules` can break inside Linux containers).

**Interview-Ready Answer:**
1. **Layer Caching & `npm ci`:** Copying `package*.json` and running `npm ci` before `COPY . .` caches the dependency layer so test-file edits don't trigger slow dependency reinstalls, and `npm ci` avoids `package-lock.json` drift.
2. **`.dockerignore` (Security + Speed):** Without `.dockerignore`, `.env` secrets and `.git` history get baked into image layers, while `node_modules` and report folders bloat the build context (and host-OS `node_modules` can break inside Linux containers).
3. **`node:22-alpine` vs Browser Tests:** `node:22-alpine` has no Chromium/Firefox binaries and uses `musl libc`, which Playwright's standard Ubuntu/glibc browser builds don't support. Use `node:22-alpine` for API-only runs (`--project=api`) and `mcr.microsoft.com/playwright` for browser/hybrid tests.
