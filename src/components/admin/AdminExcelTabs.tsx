"use client";

import { useEffect, useMemo, useState } from "react";
import { FileSpreadsheet, Plus, Trash2, Upload } from "lucide-react";
import { parseCheatsSpreadsheet, parseUpcomingSpreadsheet } from "@/lib/utils";

interface CheatRow {
  id: number;
  gameName: string;
  code: string;
  purpose: string;
  description: string;
}

export function AdminCheatsTab({
  onNotify,
}: {
  onNotify: (msg: string, type?: "ok" | "err") => void;
}) {
  const [cheats, setCheats] = useState<CheatRow[]>([]);
  const [rawPaste, setRawPaste] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const res = await fetch("/api/admin/cheats");
    if (res.ok) {
      const data = await res.json();
      setCheats(data.cheats ?? []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const preview = useMemo(() => parseCheatsSpreadsheet(rawPaste), [rawPaste]);

  const handleImport = async () => {
    if (preview.length === 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/cheats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw: rawPaste }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Error importando trucos", "err");
        return;
      }
      onNotify(`Se importaron ${data.count} trucos correctamente.`);
      setRawPaste("");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const fillExample = () => {
    setRawPaste(
      `Nombre del juego\tCódigo de truco\tPara qué sirve\tDescripción\nGTA San Andreas\tHESOYAM\tSalud, blindaje y $250,000\tRestaura la vida, añade chaleco antibalas y repara tu vehículo.\nGTA San Andreas\tAEZAKMI\tNunca ser buscado\tLa policía no te perseguirá aunque cometas infracciones.\nStarblaze 2088\tLASERMAX\tDisparo triple\tActiva cañones laterales durante la partida.`
    );
  };

  const deleteCheat = async (id: number) => {
    await fetch(`/api/admin/cheats?id=${id}`, { method: "DELETE" });
    setCheats((prev) => prev.filter((c) => c.id !== id));
    onNotify("Truco eliminado.");
  };

  const deleteGameGroup = async (gameName: string) => {
    if (!confirm(`¿Eliminar todos los trucos de "${gameName}"?`)) return;
    await fetch(
      `/api/admin/cheats?gameName=${encodeURIComponent(gameName)}`,
      { method: "DELETE" }
    );
    setCheats((prev) => prev.filter((c) => c.gameName !== gameName));
    onNotify(`Trucos de "${gameName}" eliminados.`);
  };

  const grouped = useMemo(() => {
    const map = new Map<string, CheatRow[]>();
    for (const c of cheats) {
      const arr = map.get(c.gameName) ?? [];
      arr.push(c);
      map.set(c.gameName, arr);
    }
    return Array.from(map.entries());
  }, [cheats]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-2xl text-white">
          Trucos de Juegos (Importar desde Excel)
        </h2>
        <p className="text-xs text-[var(--jp-muted)]">
          Copia y pega las columnas directamente desde Excel o Google Sheets:{" "}
          <strong className="text-white">
            Nombre del juego | Código de truco | Para qué sirve | Descripción
          </strong>
          .
        </p>
      </div>

      <div className="jp-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-300">
            <FileSpreadsheet className="w-4 h-4" />
            Pegar planilla de Excel (TSV / CSV)
          </span>
          <button
            type="button"
            onClick={fillExample}
            className="text-xs text-sky-300 hover:underline cursor-pointer"
          >
            Cargar ejemplo de prueba
          </button>
        </div>

        <textarea
          rows={6}
          value={rawPaste}
          onChange={(e) => setRawPaste(e.target.value)}
          placeholder={
            "Nombre del juego\tCódigo de truco\tPara qué sirve\tDescripción\nMinecraft\t/gamemode creative\tModo creativo\tPermite volar y usar bloques infinitos."
          }
          className="jp-input w-full px-3.5 py-2.5 text-xs font-mono-code"
        />

        {preview.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs text-emerald-300 font-semibold">
              Vista previa: {preview.length} filas listas para importar
            </p>
            <div className="max-h-52 overflow-auto rounded-lg border border-[var(--jp-border)]">
              <table className="w-full text-left text-xs">
                <thead className="bg-black/40 text-[var(--jp-muted)]">
                  <tr>
                    <th className="py-2 px-3">Juego</th>
                    <th className="py-2 px-3">Código</th>
                    <th className="py-2 px-3">Para qué sirve</th>
                    <th className="py-2 px-3">Descripción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--jp-border)]">
                  {preview.slice(0, 20).map((r, i) => (
                    <tr key={i}>
                      <td className="py-1.5 px-3 text-white font-semibold">
                        {r.gameName}
                      </td>
                      <td className="py-1.5 px-3 font-mono-code text-amber-300">
                        {r.code}
                      </td>
                      <td className="py-1.5 px-3 text-gray-200">{r.purpose}</td>
                      <td className="py-1.5 px-3 text-[var(--jp-muted)]">
                        {r.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          disabled={busy || preview.length === 0}
          onClick={handleImport}
          className="jp-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-40"
        >
          <Upload className="w-4 h-4" />
          <span>
            {busy ? "Importando..." : `Importar ${preview.length} trucos`}
          </span>
        </button>
      </div>

      {/* Existing grouped cheats */}
      <div className="space-y-3">
        <h3 className="font-display font-bold text-base text-white">
          Juegos registrados ({grouped.length} juegos · {cheats.length} trucos)
        </h3>
        {grouped.map(([gameName, rows]) => (
          <div key={gameName} className="jp-card overflow-hidden">
            <div className="px-4 py-2.5 bg-white/[0.03] border-b border-[var(--jp-border)] flex items-center justify-between">
              <span className="font-bold text-sm text-white">
                {gameName}{" "}
                <span className="text-xs text-[var(--jp-muted)] font-normal">
                  ({rows.length})
                </span>
              </span>
              <button
                type="button"
                onClick={() => deleteGameGroup(gameName)}
                className="text-xs text-red-400 hover:underline cursor-pointer"
              >
                Eliminar grupo
              </button>
            </div>
            <div className="divide-y divide-[var(--jp-border)]">
              {rows.map((r) => (
                <div
                  key={r.id}
                  className="px-4 py-2 text-xs flex items-center justify-between gap-3"
                >
                  <div className="flex flex-wrap items-center gap-3 min-w-0">
                    <span className="font-mono-code font-bold text-amber-300">
                      {r.code}
                    </span>
                    <span className="text-white font-medium">{r.purpose}</span>
                    <span className="text-[var(--jp-muted)] truncate max-w-md">
                      {r.description}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCheat(r.id)}
                    className="p-1 text-red-400 hover:bg-red-500/15 rounded cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface UpcomingRow {
  id: number;
  groupName: string;
  fileName: string;
  platform: string;
  description: string;
  status: "pending" | "in_progress" | "uploaded";
  votesCount: number;
}

export function AdminUpcomingTab({
  onNotify,
}: {
  onNotify: (msg: string, type?: "ok" | "err") => void;
}) {
  const [items, setItems] = useState<UpcomingRow[]>([]);
  const [rawPaste, setRawPaste] = useState("");
  const [defaultGroup, setDefaultGroup] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const res = await fetch("/api/admin/upcoming");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const preview = useMemo(
    () => parseUpcomingSpreadsheet(rawPaste, defaultGroup),
    [rawPaste, defaultGroup]
  );

  const handleImport = async () => {
    if (preview.length === 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/upcoming", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw: rawPaste, defaultGroup }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Error importando lista", "err");
        return;
      }
      onNotify(`Se agregaron ${data.count} archivos a la lista.`);
      setRawPaste("");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const updateStatus = async (
    id: number,
    status: "pending" | "in_progress" | "uploaded"
  ) => {
    const res = await fetch("/api/admin/upcoming", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, status } : i))
      );
      onNotify("Estado actualizado.");
    }
  };

  const deleteItem = async (id: number) => {
    await fetch(`/api/admin/upcoming?id=${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((i) => i.id !== id));
    onNotify("Elemento eliminado.");
  };

  const fillExample = () => {
    setRawPaste(
      `Nombre del Archivo\tPlataforma\tDescripción\nInkscape 1.4 Vector\tProgramas para Windows\tEditor de gráficos vectoriales gratuito en español.\nVLC Media Player 3.0.21\tProgramas para Windows\tReproductor multimedia universal compatible con todos los códecs.\nBattle for Wesnoth 1.18\tJuegos para PC\tJuego de estrategia por turnos de fantasía con múltiples campañas.`
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-2xl text-white">
          Lista de Juegos por Subir (Excel)
        </h2>
        <p className="text-xs text-[var(--jp-muted)]">
          Copia y pega desde Excel:{" "}
          <strong className="text-white">
            Nombre del Archivo | Plataforma | Descripción
          </strong>{" "}
          (se agrupa automáticamente por tipo de archivo o puedes indicar 4 columnas empezando por el Grupo).
        </p>
      </div>

      <div className="jp-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={defaultGroup}
            onChange={(e) => setDefaultGroup(e.target.value)}
            placeholder="Grupo fijo opcional (ej. Programas para Windows) — dejar vacío para auto-agrupar"
            className="jp-input flex-1 min-w-[240px] px-3 py-2 text-xs"
          />
          <button
            type="button"
            onClick={fillExample}
            className="text-xs text-sky-300 hover:underline cursor-pointer"
          >
            Cargar ejemplo de Excel
          </button>
        </div>

        <textarea
          rows={5}
          value={rawPaste}
          onChange={(e) => setRawPaste(e.target.value)}
          placeholder={
            "Nombre del Archivo\tPlataforma\tDescripción\nKrita 5.2\tProgramas para Windows\tIlustración digital profesional"
          }
          className="jp-input w-full px-3.5 py-2.5 text-xs font-mono-code"
        />

        {preview.length > 0 ? (
          <div className="max-h-48 overflow-auto rounded-lg border border-[var(--jp-border)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-black/40 text-[var(--jp-muted)]">
                <tr>
                  <th className="py-1.5 px-3">Grupo</th>
                  <th className="py-1.5 px-3">Archivo</th>
                  <th className="py-1.5 px-3">Plataforma</th>
                  <th className="py-1.5 px-3">Descripción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--jp-border)]">
                {preview.map((r, i) => (
                  <tr key={i}>
                    <td className="py-1.5 px-3 text-[var(--jp-primary)] font-semibold">
                      {r.groupName}
                    </td>
                    <td className="py-1.5 px-3 text-white">{r.fileName}</td>
                    <td className="py-1.5 px-3 text-sky-300">{r.platform}</td>
                    <td className="py-1.5 px-3 text-[var(--jp-muted)]">
                      {r.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        <button
          type="button"
          disabled={busy || preview.length === 0}
          onClick={handleImport}
          className="jp-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-40"
        >
          <Plus className="w-4 h-4" />
          <span>
            {busy ? "Importando..." : `Importar ${preview.length} elementos`}
          </span>
        </button>
      </div>

      <div className="jp-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-black/25 text-[var(--jp-muted)] uppercase border-b border-[var(--jp-border)]">
            <tr>
              <th className="py-2.5 px-4">Grupo</th>
              <th className="py-2.5 px-3">Archivo</th>
              <th className="py-2.5 px-3">Plataforma</th>
              <th className="py-2.5 px-3">Votos</th>
              <th className="py-2.5 px-3">Estado</th>
              <th className="py-2.5 px-4 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--jp-border)]">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-white/[0.02]">
                <td className="py-2.5 px-4 font-semibold text-[var(--jp-primary)]">
                  {item.groupName}
                </td>
                <td className="py-2.5 px-3 text-white font-medium">
                  {item.fileName}
                </td>
                <td className="py-2.5 px-3 text-sky-300">{item.platform}</td>
                <td className="py-2.5 px-3 font-mono-code text-gray-300">
                  {item.votesCount}
                </td>
                <td className="py-2.5 px-3">
                  <select
                    value={item.status}
                    onChange={(e) =>
                      updateStatus(
                        item.id,
                        e.target.value as "pending" | "in_progress" | "uploaded"
                      )
                    }
                    className="jp-input px-2 py-1 text-xs"
                  >
                    <option value="pending">Pendiente</option>
                    <option value="in_progress">Subiendo</option>
                    <option value="uploaded">Subido</option>
                  </select>
                </td>
                <td className="py-2.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => deleteItem(item.id)}
                    className="p-1 text-red-400 hover:bg-red-500/15 rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
