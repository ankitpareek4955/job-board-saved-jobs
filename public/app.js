const list = document.getElementById("jobs");
const savedList = document.getElementById("saved");
const search = document.getElementById("search");
const status = document.getElementById("status");

let savedIds = new Set();

function formatJob(job) {
  return `${job.title} at ${job.company}, ${job.location}. Rs ${job.stipend.toLocaleString("en-IN")} a month.`;
}

function showError(message = "") {
  status.textContent = message;
  status.hidden = !message;
}

async function renderSaved() {
  const res = await fetch("/api/saved");
  if (!res.ok) {
    showError("Could not load saved jobs.");
    return;
  }

  const jobs = await res.json();
  savedIds = new Set(jobs.map((j) => j.id));
  savedList.innerHTML = "";

  if (jobs.length === 0) {
    const li = document.createElement("li");
    li.className = "muted";
    li.textContent = "No saved jobs yet.";
    savedList.append(li);
    return;
  }

  for (const job of jobs) {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = formatJob(job);

    const removeBtn = document.createElement("button");
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", async () => {
      showError();
      const delRes = await fetch(`/api/saved/${encodeURIComponent(job.id)}`, {
        method: "DELETE",
      });
      if (!delRes.ok) {
        const data = await delRes.json().catch(() => ({}));
        showError(data.error || "Could not remove job.");
        return;
      }
      await renderSaved();
      await show(search.value);
    });

    li.append(text, removeBtn);
    savedList.append(li);
  }
}

async function show(query = "") {
  const res = await fetch(`/api/jobs?q=${encodeURIComponent(query)}`);
  if (!res.ok) {
    showError("Could not load jobs.");
    return;
  }

  const jobs = await res.json();
  list.innerHTML = "";

  for (const job of jobs) {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = formatJob(job);

    const saveBtn = document.createElement("button");
    const isSaved = savedIds.has(job.id);
    saveBtn.textContent = isSaved ? "Saved" : "Save";
    saveBtn.disabled = isSaved;

    saveBtn.addEventListener("click", async () => {
      showError();
      const saveRes = await fetch("/api/saved", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId: job.id }),
      });
      if (!saveRes.ok) {
        const data = await saveRes.json().catch(() => ({}));
        showError(data.error || "Could not save job.");
        return;
      }
      await renderSaved();
      await show(search.value);
    });

    li.append(text, saveBtn);
    list.append(li);
  }
}

search.addEventListener("input", () => show(search.value));

await renderSaved();
await show();