/** Display only. Never send this value to the API. */
export const MEMBER_CONTACT_MARK = "-";

/** A stored phone number. `null` means the number was not kept, usually because another member already has it. */
export function memberContactText(contact: string | null | undefined): string {
  return contact !== null && contact !== undefined && contact.length > 0 ? contact : MEMBER_CONTACT_MARK;
}

/** A real phone number that can be stored. "-" and a blank field are not numbers. */
export function isStoredContact(value: string): boolean {
  return value.length > 0 && value !== MEMBER_CONTACT_MARK && /[^ \t\r\n]/.test(value);
}

/**
 * Name search still matches a member with no phone number.
 * A phone search does not, and searching for the display mark does not either.
 */
export function memberMatchesSearch(member: { fullName: string; contact: string | null }, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (needle.length === 0) {
    return true;
  }
  if (member.fullName.toLowerCase().includes(needle)) {
    return true;
  }
  return member.contact !== null && member.contact.toLowerCase().includes(needle);
}

/** The downloaded member CSV shows "-" where the API left contact empty. Other columns stay as returned. */
export function memberExportCsv(csv: string): string {
  const rows = parseCsv(csv);
  if (rows.length === 0) {
    return csv;
  }
  const contact = rows[0]?.indexOf("contact") ?? -1;
  if (contact < 0) {
    return csv;
  }
  return rows
    .map((row, index) => {
      if (index === 0 || row[contact] === undefined || row[contact].length > 0) {
        return row;
      }
      const next = [...row];
      next[contact] = MEMBER_CONTACT_MARK;
      return next;
    })
    .map((row) => row.map(csvCell).join(","))
    .join("\n");
}

function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}
