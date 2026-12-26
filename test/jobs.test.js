import { test } from "node:test";
import assert from "node:assert/strict";
import { loadJobs, searchJobs, findJob } from "../lib/jobs.js";

test("loads jobs from jobs.json", async () => {
  const jobs = await loadJobs();
  assert.ok(Array.isArray(jobs));
  assert.ok(jobs.length > 0);
  assert.equal(jobs[0].id, "j1");
});

test("searchJobs filters by title, company, and location", async () => {
  const jobs = await loadJobs();

  assert.equal(searchJobs(jobs, "").length, jobs.length);
  assert.equal(searchJobs(jobs, null).length, jobs.length);

  const remote = searchJobs(jobs, "remote");
  assert.ok(remote.length > 0);
  assert.ok(remote.every((job) => job.location.toLowerCase().includes("remote")));

  const byCompany = searchJobs(jobs, "kite");
  assert.equal(byCompany.length, 1);
  assert.equal(byCompany[0].id, "j2");

  const byTitle = searchJobs(jobs, "backend");
  assert.equal(byTitle.length, 1);
  assert.equal(byTitle[0].id, "j6");
});

test("findJob returns matching job or undefined", async () => {
  const jobs = await loadJobs();
  assert.equal(findJob(jobs, "j1")?.company, "Brightlane Retail");
  assert.equal(findJob(jobs, "missing"), undefined);
});
