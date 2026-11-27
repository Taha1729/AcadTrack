import assert from "node:assert/strict";
import test from "node:test";
import { parseSyllabusModelOutput } from "../src/services/syllabus-extraction.js";

test("syllabus extraction accepts only the editable syllabus shape", () => {
  const result = parseSyllabusModelOutput(JSON.stringify({
    courseDescription: "An introduction to biology.",
    units: [{
      title: "Cell biology",
      topics: [{
        title: "Cell structure",
        subtopics: [{ title: "Membranes" }],
      }],
    }],
  }));
  assert.equal(result.units[0].topics[0].subtopics[0].title, "Membranes");
});

test("malformed or out-of-scope Gemini output is rejected without echoing it", () => {
  assert.throws(
    () => parseSyllabusModelOutput("{not-json"),
    (error) => error.status === 502 && error.message.includes("malformed"),
  );
  assert.throws(
    () => parseSyllabusModelOutput(JSON.stringify({
      courseDescription: null,
      units: [],
      deadlines: ["Friday"],
    })),
    (error) => error.status === 502 && !error.message.includes("Friday"),
  );
});
