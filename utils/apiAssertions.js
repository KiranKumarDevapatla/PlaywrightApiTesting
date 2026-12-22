import { expect } from "@playwright/test";
import  Ajv  from "ajv";

const ajv = new Ajv({ allErrors: true });

export function assertValidSchema(data, schema) {
  const validate = ajv.compile(schema);
  const isValid = validate(data);
  expect(isValid, JSON.stringify(validate.errors, null, 2)).toBe(true);
}

export function assertJsonContentType(response) {
  expect(response.headers()["content-type"]).toContain("application/json");
}

export function assertResponseTime(durationMs, maxMs = 3000) {
  expect(
    durationMs,
    `Expected response under ${maxMs}ms, got ${Math.round(durationMs)}ms`,
  ).toBeLessThan(maxMs);
}
