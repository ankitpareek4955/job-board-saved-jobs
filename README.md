### What was built
- **Backend API (`server.js`, `lib/saved.js`):**
  - `GET /api/saved` joins saved IDs from `saved.json` against `jobs.json`.
  - `POST /api/saved` validates `{ "jobId": "..." }` (16 KB limit, malformed JSON check), returns `404` for unknown IDs, `201` on first save, and `200` if already saved (no duplicates).
  - `DELETE /api/saved/:jobId` removes a saved job ID and returns `404` if not found.
- **Persistence:** Saved IDs are stored in `saved.json` using atomic writes (`.tmp` + `rename`) so they persist across reloads without a database.
- **Dashboard UI (`public/index.html`, `public/app.js`):**
  - Zero-dependency Jobie-inspired dashboard layout with a purple sidebar, view tabs (**Dashboard**, **Search Jobs**, **Saved Jobs**), and responsive design.
  - Four live KPI stat cards (**Total Jobs**, **Saved Jobs**, **Remote Roles**, **Avg. Stipend**) computed directly from `/api/jobs` and `/api/saved`.
  - **Save** / disabled **Saved** buttons on job cards, **Remove** buttons on saved jobs, location filter chips, and an inline error alert (`role="alert"`).
- **Tests (`test/saved.test.js`):** Node built-in test runner tests covering empty state, save, list, duplicate handling, remove, unknown `jobId`, missing `jobId`, and malformed JSON using an isolated temp directory.

### Tools used

### Tools used
- **VS Code -** Editing, debugging, and managing the project files.
- **Node.js (v20+) & npm:** Running the server (`npm start`) and built-in test runner (`npm test`).
- **PowerShell:** Running local commands, testing API endpoints, and verifying persistence.
- **Git & GitHub:** Version control and hosting the public repository.