// Small helpers for calling the FastAPI backend with the logged-in user's token.
import { supabase } from "../supabaseClient";

export const API_URL = (import.meta.env?.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

export const authHeaders = async () => {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("Not logged in");
  return { Authorization: `Bearer ${session.access_token}` };
};

/** fetch JSON from the backend; throws Error(detail) on a non-2xx response. */
export const apiFetch = async (path, { method = "GET", body, auth = true } = {}) => {
  const headers = auth ? await authHeaders() : {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = Array.isArray(data.detail)
      ? data.detail.map((d) => d.msg).join(", ")
      : data.detail;
    throw new Error(detail || `Request failed (${res.status})`);
  }
  return data;
};

// Save a Blob as a file. The link is added to the page and removed a moment later,
// which Firefox and Safari need for the download to start.
export const saveBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 1500);
};

const filenameFrom = (res, fallback) => {
  const disposition = res.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^";]+)"?/);
  return match ? match[1] : fallback;
};

const downloadError = async (res) => {
  const data = await res.json().catch(() => ({}));
  const detail = Array.isArray(data.detail) ? data.detail.map((d) => d.msg).join(", ") : data.detail;
  return new Error(detail || `Download failed (${res.status})`);
};

/** Download a file (PDF / Excel / CSV) from an authenticated GET endpoint. */
export const apiDownload = async (path, fallbackName = "download") => {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { headers: await authHeaders() });
  } catch {
    throw new Error("Can't reach the server. If it was idle, wait 30 seconds and try again.");
  }
  if (!res.ok) throw await downloadError(res);
  saveBlob(await res.blob(), filenameFrom(res, fallbackName));
};

/**
 * Export a table shown on a page as a branded PDF, Excel or CSV file.
 * table = { title, subtitle, columns: [{key, label, type: "text"|"number"|"money"}], rows, summary, notes }
 */
export const exportTable = async (format, table) => {
  let res;
  try {
    res = await fetch(`${API_URL}/reports/export-table`, {
      method: "POST",
      headers: { ...(await authHeaders()), "Content-Type": "application/json" },
      body: JSON.stringify({ ...table, format }),
    });
  } catch {
    throw new Error("Can't reach the server. If it was idle, wait 30 seconds and try again.");
  }
  if (!res.ok) throw await downloadError(res);
  const slug = (table.title || "export").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  saveBlob(await res.blob(), filenameFrom(res, `StreamSync-${slug}.${format}`));
};

export const peso = (amount) =>
  `₱${Number(amount || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Today's date in the Philippines as YYYY-MM-DD (for <input type="date" min>). */
export const todayPH = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
