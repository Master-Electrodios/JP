"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Search,
} from "lucide-react";

interface CheatItem {
  id: number;
  gameName: string;
  code: string;
  purpose: string;
  description: string;
}

interface CheatGroup {
  gameName: string;
  items: CheatItem[];
}

export function CheatsClient({
  initialGroups,
  initialQuery = "",
}: {
  initialGroups: CheatGroup[];
  initialQuery?: string;
}) {
  const [search, setSearch] = useState(initialQuery);
  const [selectedGames, setSelectedGames] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return initialGroups;
    return initialGroups
      .map((g) => {
        if (g.gameName.toLowerCase().includes(q)) return g;
        const matched = g.items.filter(
          (item) =>
            item.code.toLowerCase().includes(q) ||
            item.purpose.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q)
        );
        return matched.length > 0 ? { ...g, items: matched } : null;
      })
      .filter((g): g is CheatGroup => g !== null);
  }, [initialGroups, search]);

  const toggleSelectGame = (gameName: string) => {
    setSelectedGames((prev) =>
      prev.includes(gameName)
        ? prev.filter((g) => g !== gameName)
        : [...prev, gameName]
    );
  };

  const selectAllVisible = () => {
    const names = filteredGroups.map((g) => g.gameName);
    if (names.every((n) => selectedGames.includes(n))) {
      setSelectedGames([]);
    } else {
      setSelectedGames(names);
    }
  };

  const handleCopyCode = async (id: number, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const buildExportUrl = (games: string[], format: "txt" | "csv") => {
    const params = new URLSearchParams();
    params.set("format", format);
    if (games.length > 0) {
      params.set("games", games.join("||"));
    }
    return `/api/cheats/export?${params.toString()}`;
  };

  const totalCheats = filteredGroups.reduce((acc, g) => acc + g.items.length, 0);

  return (
    <div className="space-y-6">
      {/* Toolbar: Search + Multi-Game Download */}
      <div className="jp-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--jp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar juego, código de truco o efecto..."
            className="jp-input w-full pl-10 pr-3 py-2.5 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={selectAllVisible}
            className="px-3 py-2 rounded-lg border border-[var(--jp-border)] bg-white/5 hover:bg-white/10 text-xs font-medium text-white cursor-pointer"
          >
            {filteredGroups.length > 0 &&
            filteredGroups.every((g) => selectedGames.includes(g.gameName))
              ? "Deseleccionar todos"
              : "Seleccionar todos"}
          </button>

          <a
            href={buildExportUrl(selectedGames, "txt")}
            className="jp-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>
              {selectedGames.length > 0
                ? `Descargar ${selectedGames.length} seleccionados (.TXT)`
                : "Descargar todos (.TXT)"}
            </span>
          </a>

          <a
            href={buildExportUrl(selectedGames, "csv")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-xs font-bold transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>
              {selectedGames.length > 0
                ? `Excel/CSV (${selectedGames.length})`
                : "Excel/CSV (Todo)"}
            </span>
          </a>
        </div>
      </div>

      <p className="text-xs text-[var(--jp-muted)]">
        Mostrando <strong className="text-white">{filteredGroups.length}</strong>{" "}
        juegos y <strong className="text-white">{totalCheats}</strong> trucos. Haz
        clic sobre cualquier código para copiarlo al portapapeles o marca varios
        juegos para descargar su lista conjunta.
      </p>

      {filteredGroups.length === 0 ? (
        <div className="jp-card p-10 text-center text-sm text-[var(--jp-muted)]">
          No se encontraron trucos que coincidan con &ldquo;{search}&rdquo;.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredGroups.map((group) => {
            const isSelected = selectedGames.includes(group.gameName);
            const isCollapsed = Boolean(collapsed[group.gameName]);
            return (
              <div
                key={group.gameName}
                className={`jp-card overflow-hidden transition-colors ${
                  isSelected ? "border-[var(--jp-primary)]" : ""
                }`}
              >
                <div className="px-4 sm:px-5 py-3.5 bg-white/[0.02] border-b border-[var(--jp-border)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelectGame(group.gameName)}
                      aria-label={`Seleccionar ${group.gameName}`}
                      className="w-4 h-4 accent-[var(--jp-primary)] rounded cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsed((prev) => ({
                          ...prev,
                          [group.gameName]: !prev[group.gameName],
                        }))
                      }
                      className="flex items-center gap-2 text-left cursor-pointer group"
                    >
                      <h2 className="font-display font-bold text-lg text-white group-hover:text-[var(--jp-primary-hover)] transition-colors">
                        {group.gameName}
                      </h2>
                      <span className="text-[11px] font-mono-code px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                        {group.items.length} trucos
                      </span>
                      {isCollapsed ? (
                        <ChevronDown className="w-4 h-4 text-[var(--jp-muted)]" />
                      ) : (
                        <ChevronUp className="w-4 h-4 text-[var(--jp-muted)]" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={buildExportUrl([group.gameName], "txt")}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-[var(--jp-border)] text-xs text-gray-200 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-[var(--jp-primary)]" />
                      <span>.TXT</span>
                    </a>
                    <a
                      href={buildExportUrl([group.gameName], "csv")}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-[var(--jp-border)] text-xs text-gray-200 transition-colors"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                      <span>.CSV</span>
                    </a>
                  </div>
                </div>

                {!isCollapsed ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="text-[11px] uppercase tracking-wider text-[var(--jp-muted)] border-b border-[var(--jp-border)] bg-black/20">
                        <tr>
                          <th className="py-2.5 px-4 w-56">Código (clic para copiar)</th>
                          <th className="py-2.5 px-4 w-56">Para qué sirve</th>
                          <th className="py-2.5 px-4">Descripción</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--jp-border)]">
                        {group.items.map((cheat) => {
                          const isCopied = copiedId === cheat.id;
                          return (
                            <tr
                              key={cheat.id}
                              className="hover:bg-white/[0.02] transition-colors"
                            >
                              <td className="py-3 px-4">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyCode(cheat.id, cheat.code)
                                  }
                                  title="Clic para copiar truco"
                                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono-code text-xs font-bold border transition-all cursor-pointer ${
                                    isCopied
                                      ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-200"
                                      : "bg-amber-500/10 border-amber-500/30 text-amber-200 hover:bg-amber-500/20"
                                  }`}
                                >
                                  <span>{cheat.code}</span>
                                  {isCopied ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5 opacity-70" />
                                  )}
                                </button>
                                {isCopied ? (
                                  <span className="ml-2 text-[11px] text-emerald-400 font-semibold">
                                    ¡Copiado!
                                  </span>
                                ) : null}
                              </td>
                              <td className="py-3 px-4 font-semibold text-white">
                                {cheat.purpose}
                              </td>
                              <td className="py-3 px-4 text-gray-300 text-xs sm:text-sm">
                                {cheat.description || "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
