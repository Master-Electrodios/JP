export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

/**
 * Sorts secondary categories alphabetically in Spanish (e.g. 3D, Acción, Aventura, FPS, Monstruos, Terror).
 * Deduplicates case-insensitively and removes any duplicate of the primary category.
 */
export function sortCategoriesAlphabetically(
  categories: string[],
  primaryCategory?: string
): string[] {
  const primaryNorm = (primaryCategory ?? "").trim().toLowerCase();
  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const raw of categories) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (key === primaryNorm || seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
  }

  return cleaned.sort((a, b) =>
    a.localeCompare(b, "es", { sensitivity: "base", numeric: true })
  );
}

export function normalizePrimaryCategory(category: string): string {
  return category.trim().toLocaleUpperCase("es-ES");
}

export function isSafeUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isSafeImageUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  return isSafeUrl(trimmed);
}

/**
 * Converts YouTube or Vimeo URLs into safe embed URLs.
 */
export function toEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(trimmed);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname.startsWith("/embed/")) {
        const id = u.pathname.split("/")[2];
        if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
          return `https://www.youtube-nocookie.com/embed/${id}`;
        }
      }
      const v = u.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return `https://www.youtube-nocookie.com/embed/${v}`;
      }
      if (u.pathname.startsWith("/shorts/")) {
        const id = u.pathname.split("/")[2];
        if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
          return `https://www.youtube-nocookie.com/embed/${id}`;
        }
      }
    }
    if (host === "youtu.be") {
      const id = u.pathname.replace(/^\//, "").split("/")[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return `https://www.youtube-nocookie.com/embed/${id}`;
      }
    }
    if (host === "vimeo.com") {
      const id = u.pathname.replace(/^\//, "").split("/")[0];
      if (id && /^\d{5,15}$/.test(id)) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }
    if (host === "player.vimeo.com" && u.pathname.startsWith("/video/")) {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}

export function formatCents(cents: number, symbol = "$"): string {
  const dollars = cents / 100;
  return `${symbol}${dollars.toFixed(2)} USD`;
}

export function formatDateEs(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return "—";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Parses copy-pasted Excel / Google Sheets (TSV), semicolon-CSV, or comma-CSV text into rows of cells.
 */
export function parseSpreadsheetRows(raw: string): string[][] {
  const normalized = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!normalized) return [];

  const lines = normalized.split("\n").filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];

  // Detect delimiter: Excel copy-paste always uses tab (\t)
  const firstLine = lines[0];
  let delimiter = "\t";
  if (!firstLine.includes("\t")) {
    if (firstLine.includes(";")) {
      delimiter = ";";
    } else if (firstLine.includes("|")) {
      delimiter = "|";
    } else {
      delimiter = ",";
    }
  }

  return lines.map((line) => {
    const cells: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  });
}

export interface ParsedCheatRow {
  gameName: string;
  code: string;
  purpose: string;
  description: string;
}

export function parseCheatsSpreadsheet(raw: string): ParsedCheatRow[] {
  const rows = parseSpreadsheetRows(raw);
  const result: ParsedCheatRow[] = [];

  for (let i = 0; i < rows.length; i++) {
    const cols = rows[i];
    const gameName = (cols[0] ?? "").trim();
    const code = (cols[1] ?? "").trim();
    const purpose = (cols[2] ?? "").trim();
    const description = (cols[3] ?? "").trim();

    if (!gameName || !code) continue;

    // Skip header row if detected
    if (i === 0) {
      const gLow = gameName.toLowerCase();
      const cLow = code.toLowerCase();
      if (
        (gLow.includes("nombre") || gLow === "juego" || gLow === "game") &&
        (cLow.includes("codigo") || cLow.includes("código") || cLow.includes("truco") || cLow === "code")
      ) {
        continue;
      }
    }

    result.push({
      gameName,
      code,
      purpose: purpose || "Efecto especial",
      description,
    });
  }

  return result;
}

export interface ParsedUpcomingRow {
  groupName: string;
  fileName: string;
  platform: string;
  description: string;
}

export function inferUpcomingGroup(platform: string): string {
  const p = platform.trim();
  if (!p) return "Otros Archivos";
  const low = p.toLowerCase();
  if (low.includes("programa") && low.includes("windows")) return "Programas para Windows";
  if (low.includes("programa") && low.includes("linux")) return "Programas para Linux";
  if (low.includes("app") && low.includes("android")) return "Aplicaciones para Android";
  if (low.includes("aplicacion") || low.includes("aplicación")) return "Aplicaciones para Android";
  if (low.includes("sistema") || low.includes("iso") || low === "os" || low === "so") {
    return "Sistemas Operativos";
  }
  if (low.includes("navegador") || low.includes("web") || low.includes("html5")) {
    return "Jugar desde el Navegador";
  }
  if (low.includes("juego") && (low.includes("pc") || low.includes("windows"))) {
    return "Juegos para PC";
  }
  if (low.includes("juego") && low.includes("android")) {
    return "Juegos para Android";
  }
  if (low === "pc" || low === "windows" || low.startsWith("windows")) {
    return "Juegos para PC";
  }
  if (low === "android" || low.startsWith("android")) {
    return "Juegos para Android";
  }
  if (low === "linux" || low.startsWith("linux")) {
    return "Programas para Linux";
  }
  return p;
}

/**
 * Supports either:
 * 3 columns: Nombre del Archivo | Plataforma | Descripción (group inferred from Plataforma)
 * 4 columns: Grupo/Título | Nombre del Archivo | Plataforma | Descripción
 */
export function parseUpcomingSpreadsheet(
  raw: string,
  defaultGroupOverride?: string
): ParsedUpcomingRow[] {
  const rows = parseSpreadsheetRows(raw);
  const result: ParsedUpcomingRow[] = [];

  for (let i = 0; i < rows.length; i++) {
    const cols = rows[i];
    if (cols.length < 2) continue;

    // Auto-skip header row
    if (i === 0) {
      const c0 = (cols[0] ?? "").toLowerCase();
      const c1 = (cols[1] ?? "").toLowerCase();
      if (
        (c0.includes("nombre") || c0.includes("archivo") || c0.includes("grupo") || c0.includes("titulo") || c0.includes("título")) &&
        (c1.includes("plataforma") || c1.includes("nombre") || c1.includes("archivo") || c1.includes("tipo"))
      ) {
        continue;
      }
    }

    if (cols.length >= 4 && cols[3]?.trim() !== "") {
      const groupName = (cols[0] ?? "").trim() || defaultGroupOverride?.trim() || inferUpcomingGroup(cols[2] ?? "");
      const fileName = (cols[1] ?? "").trim();
      const platform = (cols[2] ?? "").trim() || groupName;
      const description = (cols[3] ?? "").trim();
      if (!fileName) continue;
      result.push({ groupName, fileName, platform, description });
    } else {
      const fileName = (cols[0] ?? "").trim();
      const platform = (cols[1] ?? "").trim() || "General";
      const description = (cols[2] ?? "").trim();
      if (!fileName) continue;
      const groupName =
        defaultGroupOverride && defaultGroupOverride.trim().length > 0
          ? defaultGroupOverride.trim()
          : inferUpcomingGroup(platform);
      result.push({ groupName, fileName, platform, description });
    }
  }

  return result;
}
