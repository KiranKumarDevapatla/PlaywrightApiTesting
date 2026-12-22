import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

export function redactSecrets(text) {
  if (text === undefined || text === null) return "";
  return String(text)
    .replace(/(token\s*=\s*)[^\s,"']+/gi, "$1***")
    .replace(/\bBearer\s+[^\s,"']+/gi, "Bearer ***");
}

export function classifyFailure(error, logs) {
  const text = `${error || ""}\n${logs || ""}`.toLowerCase();

  if (
    /\b(?:401|403)\b|unauthori[zs]ed|forbidden|authentication|authorization/.test(
      text,
    )
  ) {
    return "Auth Failure (401/403)";
  }
  if (
    /\b(?:500|501|502|503|504|505)\b|\b5\d{2}\b|internal server error|bad gateway|service unavailable|gateway timeout/.test(
      text,
    )
  ) {
    return "Backend 5xx Regression";
  }
  if (
    /schema|contract|unexpected (?:property|field)|expected .* but received|validation failed|json.*(?:match|difference)|type mismatch/.test(
      text,
    )
  ) {
    return "Schema / Contract Drift";
  }
  if (
    /timeout|timed out|etimedout|econnreset|econnrefused|network|socket hang up|enotfound|failed to fetch/.test(
      text,
    )
  ) {
    return "Timeout / Network Flake";
  }
  return "Assertion / Test Logic Mismatch";
}

function collectText(value) {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value))
    return value.map(collectText).filter(Boolean).join("\n");
  if (typeof value === "object") {
    return Object.entries(value)
      .filter(([key]) => !/attachments|screenshot|trace|blob/i.test(key))
      .map(([, item]) => collectText(item))
      .filter(Boolean)
      .join("\n");
  }
  return String(value);
}

function collectFailures(report) {
  const failures = [];

  function visitSuites(suites, inheritedFile) {
    if (!Array.isArray(suites)) return;
    for (const suite of suites) {
      const file = suite.file || inheritedFile;
      if (Array.isArray(suite.specs)) {
        for (const spec of suite.specs) {
          const specFile = spec.file || file;
          for (const test of spec.tests || []) {
            const results = test.results || [];
            const failedResults = results.filter(
              (r) =>
                r.status === "failed" ||
                r.status === "timedOut" ||
                r.status === "unexpected",
            );
            if (
              test.status === "failed" ||
              test.status === "unexpected" ||
              failedResults.length
            ) {
              failures.push({
                test,
                spec,
                file: specFile,
                results: failedResults.length ? failedResults : results,
              });
            }
          }
        }
      }
      if (Array.isArray(suite.tests)) {
        for (const test of suite.tests) {
          const results = test.results || [];
          const failedResults = results.filter(
            (r) =>
              r.status === "failed" ||
              r.status === "timedOut" ||
              r.status === "unexpected",
          );
          if (
            test.status === "failed" ||
            test.status === "unexpected" ||
            failedResults.length
          ) {
            failures.push({
              test,
              spec: suite,
              file: suite.file || inheritedFile,
              results: failedResults.length ? failedResults : results,
            });
          }
        }
      }
      visitSuites(suite.suites, file);
    }
  }

  visitSuites(report.suites, report.file);
  if (failures.length) return failures;

  // Also support reports that are an array of failure objects or a top-level failures array.
  if (Array.isArray(report))
    return report.map((item) => ({
      test: item,
      spec: item,
      file: item.file,
      results: item.results || [item],
    }));
  if (Array.isArray(report.failures))
    return report.failures.map((item) => ({
      test: item,
      spec: item,
      file: item.file,
      results: item.results || [item],
    }));
  return failures;
}

function buildGeminiPrompt({ title, file, category, errorText, logsText }) {
  return redactSecrets(
    [
      "You are a Senior SDET. Explain the root cause and suggested fix for this Playwright API test failure:",
      `Test: ${title}`,
      `File: ${file}`,
      `Category: ${category}`,
      `Error:\n${errorText}`,
      logsText ? `Logs:\n${logsText}` : "",
    ]
      .filter(Boolean)
      .join("\n\n"),
  );
}

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const resultsPath = path.resolve(
  scriptDirectory,
  "..",
  "test-results",
  "results.json",
);

let report;
try {
  report = JSON.parse(fs.readFileSync(resultsPath, "utf8"));
} catch (error) {
  console.error(`Unable to read ${resultsPath}: ${error.message}`);
  process.exitCode = 1;
  report = null;
}

if (report) {
  const failures = collectFailures(report);
  if (failures.length === 0) {
    console.log("All tests passed! 0 failures.");
  } else {
    for (const failure of failures) {
      const { test, spec, file, results } = failure;
      const result = results[0] || test;
      const error =
        result.error || test.error || result.errors || test.errors || "";
      const title =
        test.title || spec.title || test.name || spec.name || "Untitled";
      const rawError = collectText(error);
      const rawLogs = collectText([
        ...(result.stdout || []),
        ...(result.stderr || []),
      ]);
      const category = classifyFailure(rawError, rawLogs);
      const prompt = buildGeminiPrompt({
        title,
        file: file || spec.file || "",
        category,
        errorText: rawError,
        logsText: rawLogs,
      });

      console.log(`Title: ${title}`);
      console.log(`File: ${file || spec.file || ""}`);
      console.log(`Category: ${category}`);
      console.log(prompt);
    }
  }
}
