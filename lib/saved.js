import { readFile, writeFile, rename } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const DEFAULT_PATH = fileURLToPath(new URL("../saved.json", import.meta.url));

export async function loadSavedIds(path = DEFAULT_PATH) {
  try {
    const raw = await readFile(path, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? [...new Set(parsed)] : [];
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

// Write to a sibling temp file and rename so partial writes cannot corrupt saved.json.
async function saveIds(ids, path) {
  const target = path instanceof URL ? fileURLToPath(path) : path;
  const tempPath = `${target}.tmp`;
  await writeFile(tempPath, JSON.stringify(ids, null, 2), "utf8");
  await rename(tempPath, target);
}

export async function addSavedId(jobId, path = DEFAULT_PATH) {
  const ids = await loadSavedIds(path);
  const unique = new Set(ids);

  if (unique.has(jobId)) {
    return { added: false, ids };
  }

  unique.add(jobId);
  const next = [...unique];
  await saveIds(next, path);
  return { added: true, ids: next };
}

export async function removeSavedId(jobId, path = DEFAULT_PATH) {
  const ids = await loadSavedIds(path);
  const next = ids.filter((id) => id !== jobId);

  if (next.length === ids.length) {
    return { removed: false, ids };
  }

  await saveIds(next, path);
  return { removed: true, ids: next };
}
