const DEFAULT_LOCATIONS = ["All", "Remote", "Pune", "Mumbai", "Bengaluru", "Delhi NCR"];
const VIEW_TITLES = {
  dashboard: "Dashboard",
  search: "Search Jobs",
  saved: "Saved Jobs",
};
const EMPTY_SAVED_TEXT = "No saved jobs yet. Click Save on any role to keep it here.";
const EMPTY_JOBS_TEXT = "No matching jobs found.";

const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menu-toggle");
const pageTitle = document.getElementById("page-title");
const globalSearch = document.getElementById("search");
const searchViewInput = document.getElementById("search-view-input");
const locationChips = document.getElementById("location-chips");
const statusAlert = document.getElementById("status");

const navButtons = [...document.querySelectorAll(".nav-btn[data-view]")];
const viewLinks = [...document.querySelectorAll("[data-view-link]")];
const navSavedCount = document.getElementById("nav-saved-count");

const views = {
  dashboard: document.getElementById("view-dashboard"),
  search: document.getElementById("view-search"),
  saved: document.getElementById("view-saved"),
};

const kpiTotalJobs = document.getElementById("kpi-total-jobs");
const kpiSavedJobs = document.getElementById("kpi-saved-jobs");
const kpiRemoteRoles = document.getElementById("kpi-remote-roles");
const kpiAvgStipend = document.getElementById("kpi-avg-stipend");

const dashboardJobsList = document.getElementById("dashboard-jobs");
const dashboardJobsCount = document.getElementById("dashboard-jobs-count");
const dashboardSavedList = document.getElementById("dashboard-saved");
const dashboardSavedCount = document.getElementById("dashboard-saved-count");

const searchJobsList = document.getElementById("search-jobs");
const searchJobsCount = document.getElementById("search-jobs-count");

const savedJobsList = document.getElementById("saved-jobs");
const savedViewCount = document.getElementById("saved-view-count");

let currentView = readInitialView();
let activeLocation = "All";
let queryText = "";
let allJobs = [];
let matchedJobs = [];
let savedJobs = [];
let savedIds = new Set();
let searchRequestId = 0;

function readInitialView() {
  const hash = location.hash.slice(1);
  return Object.hasOwn(VIEW_TITLES, hash) ? hash : "dashboard";
}

function showError(message = "") {
  statusAlert.textContent = message;
  statusAlert.hidden = !message;
}

function setMenuOpen(open) {
  sidebar.classList.toggle("is-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
}

function setView(view, { updateHash = true } = {}) {
  if (!Object.hasOwn(VIEW_TITLES, view)) return;
  currentView = view;
  pageTitle.textContent = VIEW_TITLES[view];

  for (const [key, section] of Object.entries(views)) {
    section.hidden = key !== view;
  }

  for (const btn of navButtons) {
    btn.classList.toggle("is-active", btn.dataset.view === view);
  }

  if (updateHash && location.hash !== `#${view}`) {
    history.replaceState(null, "", `#${view}`);
  }

  setMenuOpen(false);
}

function formatStipend(amount) {
  return `Rs ${Number(amount).toLocaleString("en-IN")}/mo`;
}

function companyColorIndex(company) {
  let hash = 0;
  for (const ch of company) hash = (hash + ch.charCodeAt(0)) % 4;
  return hash;
}

function createEmptyState(message) {
  const li = document.createElement("li");
  li.className = "empty-state";
  li.textContent = message;
  return li;
}

function createJobCard(job, actionButton, { compact = false } = {}) {
  const li = document.createElement("li");
  li.className = compact ? "job-card job-card-compact" : "job-card";

  const left = document.createElement("div");
  left.className = "job-left";

  const mark = document.createElement("span");
  mark.className = `company-mark mark-${companyColorIndex(job.company)}`;
  mark.textContent = job.company.charAt(0).toUpperCase();
  mark.setAttribute("aria-hidden", "true");

  const body = document.createElement("div");
  body.className = "job-body";

  const title = document.createElement("p");
  title.className = "job-title";
  title.textContent = job.title;

  const company = document.createElement("p");
  company.className = "job-company";
  company.textContent = job.company;

  const pills = document.createElement("div");
  pills.className = "job-pills";

  const locationPill = document.createElement("span");
  locationPill.className = "pill pill-location";
  locationPill.textContent = job.location;

  const stipendPill = document.createElement("span");
  stipendPill.className = "pill pill-stipend";
  stipendPill.textContent = formatStipend(job.stipend);

  pills.append(locationPill, stipendPill);
  body.append(title, company, pills);
  left.append(mark, body);
  li.append(left, actionButton);
  return li;
}

function createSaveButton(job) {
  const btn = document.createElement("button");
  const isSaved = savedIds.has(job.id);
  btn.type = "button";
  btn.className = "btn btn-save";
  btn.textContent = isSaved ? "Saved" : "Save";
  btn.disabled = isSaved;

  btn.addEventListener("click", async () => {
    await saveJob(job.id);
  });
  return btn;
}

function createRemoveButton(job) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn btn-remove";
  btn.textContent = "Remove";

  btn.addEventListener("click", async () => {
    await removeJob(job.id);
  });
  return btn;
}

function renderKpis() {
  const remoteCount = allJobs.filter(
    (job) => job.location.toLowerCase() === "remote"
  ).length;
  const avgStipend = allJobs.length
    ? Math.round(allJobs.reduce((sum, job) => sum + Number(job.stipend), 0) / allJobs.length)
    : 0;

  kpiTotalJobs.textContent = String(allJobs.length);
  kpiSavedJobs.textContent = String(savedJobs.length);
  kpiRemoteRoles.textContent = String(remoteCount);
  kpiAvgStipend.textContent = `Rs ${avgStipend.toLocaleString("en-IN")}`;
}

function renderLocationChips() {
  const known = [...DEFAULT_LOCATIONS];
  for (const job of allJobs) {
    if (!known.some((loc) => loc.toLowerCase() === job.location.toLowerCase())) {
      known.push(job.location);
    }
  }

  locationChips.innerHTML = "";
  for (const loc of known) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = loc === activeLocation ? "chip is-active" : "chip";
    chip.textContent = loc;
    chip.setAttribute("aria-pressed", String(loc === activeLocation));
    chip.addEventListener("click", () => {
      activeLocation = loc;
      renderLocationChips();
      renderSearchJobs();
    });
    locationChips.append(chip);
  }
}

function renderDashboardJobs() {
  dashboardJobsCount.textContent = String(matchedJobs.length);
  dashboardJobsList.innerHTML = "";

  if (matchedJobs.length === 0) {
    dashboardJobsList.append(createEmptyState(EMPTY_JOBS_TEXT));
    return;
  }

  for (const job of matchedJobs) {
    dashboardJobsList.append(createJobCard(job, createSaveButton(job)));
  }
}

function renderSearchJobs() {
  const filtered =
    activeLocation === "All"
      ? matchedJobs
      : matchedJobs.filter(
          (job) => job.location.toLowerCase() === activeLocation.toLowerCase()
        );

  searchJobsCount.textContent = String(filtered.length);
  searchJobsList.innerHTML = "";

  if (filtered.length === 0) {
    searchJobsList.append(createEmptyState(EMPTY_JOBS_TEXT));
    return;
  }

  for (const job of filtered) {
    searchJobsList.append(createJobCard(job, createSaveButton(job)));
  }
}

function renderSavedSections() {
  const count = String(savedJobs.length);
  navSavedCount.textContent = count;
  dashboardSavedCount.textContent = count;
  savedViewCount.textContent = count;

  dashboardSavedList.innerHTML = "";
  savedJobsList.innerHTML = "";

  if (savedJobs.length === 0) {
    dashboardSavedList.append(createEmptyState(EMPTY_SAVED_TEXT));
    savedJobsList.append(createEmptyState(EMPTY_SAVED_TEXT));
    return;
  }

  for (const job of savedJobs) {
    dashboardSavedList.append(
      createJobCard(job, createRemoveButton(job), { compact: true })
    );
    savedJobsList.append(createJobCard(job, createRemoveButton(job)));
  }
}

function renderAll() {
  renderKpis();
  renderLocationChips();
  renderDashboardJobs();
  renderSearchJobs();
  renderSavedSections();
}

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Request failed.");
  }
  return data;
}

async function loadSaved() {
  savedJobs = await fetchJson("/api/saved");
  savedIds = new Set(savedJobs.map((job) => job.id));
}

async function loadCatalog() {
  allJobs = await fetchJson("/api/jobs");
  if (!queryText.trim()) {
    matchedJobs = allJobs;
  }
}

async function loadFilteredJobs(query) {
  const requestId = ++searchRequestId;
  const trimmed = query.trim();
  const url = trimmed ? `/api/jobs?q=${encodeURIComponent(trimmed)}` : "/api/jobs";

  try {
    const data = await fetchJson(url);
    if (requestId !== searchRequestId) return;
    matchedJobs = data;
    if (!trimmed) {
      allJobs = data;
      renderKpis();
      renderLocationChips();
    }
    renderDashboardJobs();
    renderSearchJobs();
  } catch (err) {
    if (requestId !== searchRequestId) return;
    showError(err.message || "Could not load jobs.");
  }
}

async function saveJob(jobId) {
  showError();
  try {
    await fetchJson("/api/saved", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId }),
    });
    await loadSaved();
    renderAll();
  } catch (err) {
    showError(err.message || "Could not save job.");
  }
}

async function removeJob(jobId) {
  showError();
  try {
    await fetchJson(`/api/saved/${encodeURIComponent(jobId)}`, {
      method: "DELETE",
    });
    await loadSaved();
    renderAll();
  } catch (err) {
    showError(err.message || "Could not remove job.");
  }
}

function handleSearchInput(value, source) {
  queryText = value;
  if (globalSearch.value !== value) globalSearch.value = value;
  if (searchViewInput.value !== value) searchViewInput.value = value;

  if (source === "global" && currentView === "saved" && value.trim()) {
    setView("search");
  }

  showError();
  loadFilteredJobs(value);
}

for (const btn of navButtons) {
  btn.addEventListener("click", () => setView(btn.dataset.view));
}

for (const link of viewLinks) {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    setView(link.dataset.viewLink);
  });
}

menuToggle.addEventListener("click", () => {
  setMenuOpen(!sidebar.classList.contains("is-open"));
});

window.addEventListener("hashchange", () => {
  setView(readInitialView(), { updateHash: false });
});

globalSearch.addEventListener("input", () => handleSearchInput(globalSearch.value, "global"));
searchViewInput.addEventListener("input", () => handleSearchInput(searchViewInput.value, "search"));

setView(currentView, { updateHash: false });

try {
  await Promise.all([loadCatalog(), loadSaved()]);
  renderAll();
} catch (err) {
  showError(err.message || "Could not load job board data.");
  renderAll();
}
