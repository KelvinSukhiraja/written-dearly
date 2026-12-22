import type { GuestSide } from "@/lib/supabase/types";
import { readGuestSide } from "./side.ts";
import { normalizeGuestPhone, validGuestEmail, PHONE_ERROR } from "./contact.ts";

export type CsvGuest = {
  name: string;
  side: GuestSide;
  group: string;
  phone: string;
  email: string;
  invited_count: number;
};

/** One line of the file, ready to import or with the reasons it cannot be. */
export type CsvLine = {
  /** The spreadsheet row number, counting the header as row 1. */
  row: number;
  name: string;
  guest: CsvGuest | null;
  problems: string[];
};

/**
 * Spreadsheets often store numbers as numbers, dropping the leading "+" or "0"
 * (0812… becomes 812…, +62812… becomes 62812…). Read those as Indonesian
 * numbers, the country Written Dearly serves; anything else is left as it is.
 */
export function spreadsheetPhone(value: string) {
  const raw = value.trim();
  if (/^(\+|00)/.test(raw)) return raw;
  const digits = raw.replace(/[\s().-]/g, "");
  if (!/^\d+$/.test(digits)) return raw;
  if (/^62\d{8,13}$/.test(digits)) return `+${digits}`;
  if (/^0\d{8,13}$/.test(digits)) return `+62${digits.slice(1)}`;
  if (/^8\d{7,12}$/.test(digits)) return `+62${digits}`;
  return raw;
}

/** Columns people often name differently. */
const ALIASES: Record<string, string> = {
  "full name": "name",
  "guest name": "name",
  "guest": "name",
  whatsapp: "phone",
  "whatsapp number": "phone",
  "phone number": "phone",
  mobile: "phone",
  "e-mail": "email",
  "email address": "email",
  "invited count": "invited_count",
  invited: "invited_count",
  people: "invited_count",
  seats: "invited_count",
  "party size": "invited_count",
};

export const CSV_EXAMPLE = [
  "name,side,phone,email,group,invited_count",
  "Amara Lestari,bride,+62 812 3456 7890,amara@example.com,University friends,2",
  "The Wibowo family,groom,+62 813 2222 1111,,Family,4",
  "Jonas Hartono,groom,+65 9123 4567,jonas@example.com,Work,1",
].join("\n");

/**
 * Excel writes semicolons (or tabs) between columns when the computer uses a
 * comma for decimals, as in Indonesia. The header line says which one it is.
 */
function detectDelimiter(text: string) {
  let header = "";
  let quoted = false;
  for (const c of text) {
    if (c === '"') quoted = !quoted;
    else if ((c === "\n" || c === "\r") && !quoted) {
      if (header.trim()) break;
      header = "";
      continue;
    }
    if (!quoted) header += c;
  }
  const count = (d: string) => header.split(d).length - 1;
  return [",", ";", "\t"].reduce((best, d) => (count(d) > count(best) ? d : best), ",");
}

// RFC 4180 quoting, including separators, doubled quotes and multiline fields.
function splitCsv(text: string) {
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [],
    field = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === delimiter && !quoted) {
      row.push(field);
      field = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some((v) => v.trim())) rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (quoted)
    throw new Error("A quoted field is not closed. Check the CSV file.");
  row.push(field);
  if (row.some((v) => v.trim())) rows.push(row);
  return rows;
}

/**
 * Reads every row and reports each one's problems instead of stopping at the
 * first. Throws only when the file itself cannot be read (missing columns).
 */
export function checkGuestCsv(text: string): CsvLine[] {
  const rows = splitCsv(text);
  const headers = (rows.shift() ?? []).map((v) => {
    const key = v.replace(/^﻿/, "").trim().toLowerCase().replace(/_/g, " ").replace(/\s+/g, " ");
    return ALIASES[key] ?? key.replace(/ /g, "_");
  });
  const missing = ["name", "side", "phone"].filter((key) => !headers.includes(key));
  if (missing.length)
    throw new Error(
      `CSV needs name, side and phone columns. This file is missing: ${missing.join(", ")}.`,
    );
  return rows.map((cols, index) => {
    const get = (key: string) => cols[headers.indexOf(key)]?.trim() ?? "";
    const row = index + 2;
    const problems: string[] = [];
    const name = get("name");
    const side = readGuestSide(get("side"));
    const countText = get("invited_count");
    const count = Number(countText || 1);
    if (!name) problems.push("Add a name.");
    else if (name.length > 200) problems.push("Shorten the name to 200 characters or fewer.");
    if (!side)
      problems.push(`Side must be “bride”, “groom” or “both”${get("side") ? `, not “${get("side")}”` : ""}.`);
    if (!Number.isInteger(count) || count < 1 || count > 100)
      problems.push(`People invited must be a whole number from 1 to 100${countText ? `, not “${countText}”` : ""}.`);
    const phone = normalizeGuestPhone(spreadsheetPhone(get("phone")));
    if (!phone) problems.push(get("phone") ? PHONE_ERROR : "Add a WhatsApp number with country code.");
    const email = get("email");
    if (!validGuestEmail(email)) problems.push("Enter a valid email address, or leave it empty.");
    return {
      row,
      name,
      problems,
      guest: problems.length
        ? null
        : {
            name,
            side: side!,
            group: get("group"),
            phone: phone!,
            email,
            invited_count: count,
          },
    };
  });
}

/** Strict version: every row must be valid. */
export function parseGuestCsv(text: string): CsvGuest[] {
  return checkGuestCsv(text).map((line) => {
    if (line.guest) return line.guest;
    const [first] = line.problems;
    throw new Error(
      first === PHONE_ERROR || first.startsWith("Add a WhatsApp")
        ? `Row ${line.row}: ${PHONE_ERROR}`
        : first.startsWith("Enter a valid email")
          ? `Row ${line.row}: enter a valid email address.`
          : `Check the name, side and seat count on row ${line.row}.`,
    );
  });
}
