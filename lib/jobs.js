import { readFile } from "node:fs/promises";

const DEFAULT_PATH = new URL("../jobs.json", import.meta.url);

export async function loadJobs(path = DEFAULT_PATH) {
  const raw = await readFile(path, "utf8");
  return JSON.parse(raw);
}

export function searchJobs(jobs, query) {
  const term = typeof query === "string" ? query.trim().toLowerCase() : "";
  if (!term) return jobs;

  return jobs.filter((job) =>
    [job.title, job.company, job.location].some((field) =>
      field.toLowerCase().includes(term)
    )
  );
}

export function findJob(jobs, id) {
  return jobs.find((job) => job.id === id);
}
