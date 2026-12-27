// gdrive.js
// Reads and writes the cache through a Google Apps Script web app that runs as
// the file's owner, so the Drive file itself can stay private ("Restricted").
// Every request carries a shared secret in the POST body, never in the URL.
//
// Set these env vars (see apps-script/Code.gs for setup):
//   GDRIVE_SCRIPT_URL — deployed Apps Script web app URL (ends in /exec)
//   GDRIVE_SECRET     — same long random value as the script's SECRET property
//
// Until both are set, the old public-link read and GDRIVE_WRITE_URL save are
// used so nothing breaks. Delete the LEGACY parts once the file is Restricted.

const SCRIPT_URL = process.env.GDRIVE_SCRIPT_URL || "";
const SECRET     = process.env.GDRIVE_SECRET     || "";

const LEGACY_FILE_ID   = process.env.GDRIVE_FILE_ID   || "1DlNUOrRTMMLxk6XJ90okYY7-FOEK6UQf";
const LEGACY_WRITE_URL = process.env.GDRIVE_WRITE_URL || "";

const configured = () => Boolean(SCRIPT_URL && SECRET);

async function legacyLoad() {
  console.warn("[gdrive] Private sync not configured — reading the old public link");
  const r = await fetch(`https://drive.google.com/uc?export=download&id=${LEGACY_FILE_ID}`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const text = await r.text();
  if (text.trimStart().startsWith("<")) throw new Error("Got HTML instead of JSON");
  return JSON.parse(text);
}

async function legacySave(data) {
  const r = await fetch(LEGACY_WRITE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
}

async function call(action, data) {
  const r = await fetch(SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: SECRET, action, data }),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const text = await r.text();
  if (text.trimStart().startsWith("<")) throw new Error("Got a web page instead of JSON; check the Apps Script deployment access");
  const out = JSON.parse(text);
  // Apps Script always answers HTTP 200, so failures arrive in the body.
  if (!out.ok) throw new Error(out.error || "Apps Script refused the request");
  return out;
}

export async function loadFromDrive() {
  try {
    const data = configured() ? (await call("load")).data : await legacyLoad();
    if (!data || typeof data !== "object") throw new Error("Drive returned no cache data");
    console.log("[gdrive] Cache loaded from Drive ✓");
    return data;
  } catch (e) {
    console.error("[gdrive] Load failed:", e.message);
    return null;
  }
}

export async function saveToDrive(data) {
  if (!configured() && !LEGACY_WRITE_URL) return; // no write path — skip silently
  try {
    if (configured()) await call("save", data);
    else await legacySave(data);
    console.log("[gdrive] Cache saved to Drive ✓");
  } catch (e) {
    console.error("[gdrive] Save failed:", e.message);
  }
}
