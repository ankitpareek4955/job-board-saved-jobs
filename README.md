# Job board starter

A small job board for an insiderOne work sample. It is made up: the jobs and
companies are not real.

## Run it

You need Node 20 or newer. There are no packages to install.

```
npm start      # then open http://localhost:3000
npm test       # runs the tests in test/
```

## What is here

- `server.js`: the web server. `GET /api/jobs?q=` lists jobs, `/api/saved` manages saved jobs, and `GET /` serves the page.
- `lib/jobs.js`: reading and searching the jobs.
- `lib/saved.js`: reading, deduplicating, and atomically saving job IDs in `saved.json`.
- `jobs.json`: the jobs.
- `public/`: the page and its script.
- `test/`: tests, using Node's built-in test runner.

## Saved jobs

### What was built

- File-backed persistence in `lib/saved.js` storing deduplicated job IDs in `saved.json` with atomic temp-file writes and `ENOENT` fallback to `[]`.
- API endpoints in `server.js`: `GET /api/saved`, `POST /api/saved` (16 KB limit, JSON validation, `201` on create / `200` on duplicate), and `DELETE /api/saved/:jobId`.
- `createApp({ savedPath } = {})` so tests run against an isolated temp file without touching `saved.json`.
- Frontend updates in `public/index.html` and `public/app.js` with **Save** / **Saved** buttons, a **Saved jobs** section with **Remove** buttons, and an inline `#status` alert for failed requests.
- Tests in `test/jobs.test.js` and `test/saved.test.js` using `node:test` and `node:assert/strict`.

### How to run

Requires Node 20 or newer, with no packages to install.

```
npm start      # open http://localhost:3000
npm test       # run all tests in test/
```

### Key design decision

`saved.json` stores only an array of `jobId` strings (written via a `.tmp` file and `rename`), and `GET /api/saved` joins those IDs against `jobs.json` in parallel via `Promise.all`. That avoids duplicating job details that could drift out of sync with `jobs.json` and prevents half-written files from corrupting saved state.

### What to do next

- Serialize concurrent writes in `lib/saved.js` or move to SQLite/Postgres if multiple users or processes write at the same time.
- Add per-user accounts/auth and saved-job notes or application status.
- Add a clean empty state for search results and brief loading/disabled feedback while requests are in flight.

