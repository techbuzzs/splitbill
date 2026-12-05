export function csvRows(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '"') {
      if (quoted && input[i + 1] === '"') { field += '"'; i++; }
      else if (quoted || !field) quoted = !quoted;
      else throw Error("Invalid quoted CSV field.");
    } else if (!quoted && (ch === "," || ch === "\n" || ch === "\r")) {
      row.push(field); field = "";
      if (ch !== ",") {
        if (ch === "\r" && input[i + 1] === "\n") i++;
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else field += ch;
  }
  if (quoted) throw Error("An input field has an unclosed quote.");
  row.push(field);
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

export function csvText(rows: (string | number)[][]) {
  return rows.map(row => row.map(value => {
    const text = String(value);
    const safe = typeof value === "string" && /^\s*[=+@\-\t\r]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  }).join(",")).join("\r\n");
}

export function dayKey(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n, i) => String(n).padStart(i === 0 ? 4 : 2, "0")).join("-");
}

export function daysFrom(day: string, delta: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw Error("Use a calendar date in YYYY-MM-DD format.");
  const date = new Date(day + "T00:00:00Z");
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== day) throw Error("Invalid calendar date.");
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

export function jsonArray(raw: string, limit: number): unknown[] {
  const rows: unknown = JSON.parse(raw);
  if (!Array.isArray(rows) || rows.length > limit) throw Error("Use a list of up to " + limit + " records.");
  return rows;
}
