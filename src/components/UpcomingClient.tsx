"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Clock, FolderKanban, Loader2, Search, ThumbsUp } from "lucide-react";

interface UpcomingItem {
  id: number;
  groupName: string;
  fileName: string;
  platform: string;
  description: string;
  status: string;
  votesCount: number;
}

interface UpcomingGroup {
  groupName: string;
  items: UpcomingItem[];
}

export function UpcomingClient({
  initialGroups,
}: {
  initialGroups: UpcomingGroup[];
}) {
  const [groups, setGroups] = useState<UpcomingGroup[]>(initialGroups);
  const [search, setSearch] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<string>("all");
  const [votedIds, setVotedIds] = useState<number[]>([]);

  const visibleGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groups
      .filter((g) => selectedGroup === "all" || g.groupName === selectedGroup)
      .map((g) => {
        if (!q) return g;
        const items = g.items.filter(
          (i) =>
            i.fileName.toLowerCase().includes(q) ||
            i.platform.toLowerCase().includes(q) ||
            i.description.toLowerCase().includes(q) ||
            i.groupName.toLowerCase().includes(q)
        );
        return items.length > 0 ? { ...g, items } : null;
      })
      .filter((g): g is UpcomingGroup => g !== null);
  }, [groups, search, selectedGroup]);

  const handleVote = async (itemId: number) => {
    if (votedIds.includes(itemId)) return;
    setVotedIds((prev) => [...prev, itemId]);
    try {
      const res = await fetch(`/api/upcoming/${itemId}/vote`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        const nextCount = data.item?.votesCount;
        if (typeof nextCount === "number") {
          setGroups((prev) =>
            prev.map((g) => ({
              ...g,
              items: g.items.map((i) =>
                i.id === itemId ? { ...i, votesCount: nextCount } : i
              ),
            }))
          );
        }
      }
    } catch {
      // ignore
    }
  };

  const renderStatus = (status: string) => {
    if (status === "uploaded") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
          <CheckCircle2 className="w-3 h-3" /> Subido
        </span>
      );
    }
    if (status === "in_progress") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
          <Loader2 className="w-3 h-3" /> Subiendo
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/10 text-gray-300 border border-white/10">
        <Clock className="w-3 h-3" /> Pendiente
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="jp-card p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--jp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar archivo, plataforma o descripción..."
            className="jp-input w-full pl-10 pr-3 py-2.5 text-sm"
          />
        </div>
        <select
          value={selectedGroup}
          onChange={(e) => setSelectedGroup(e.target.value)}
          className="jp-input px-3.5 py-2.5 text-sm md:w-64"
        >
          <option value="all">Todos los grupos ({groups.length})</option>
          {groups.map((g) => (
            <option key={g.groupName} value={g.groupName}>
              {g.groupName} ({g.items.length})
            </option>
          ))}
        </select>
      </div>

      {visibleGroups.length === 0 ? (
        <div className="jp-card p-10 text-center text-sm text-[var(--jp-muted)]">
          No hay archivos que coincidan con tu búsqueda.
        </div>
      ) : (
        <div className="space-y-6">
          {visibleGroups.map((group) => (
            <section key={group.groupName} className="jp-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--jp-border)] bg-white/[0.02] flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
                  <FolderKanban className="w-5 h-5 text-[var(--jp-primary)]" />
                  <span>{group.groupName}</span>
                </h2>
                <span className="text-xs font-mono-code px-2.5 py-0.5 rounded-full bg-white/10 text-gray-300">
                  {group.items.length} {group.items.length === 1 ? "archivo" : "archivos"}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-[11px] uppercase tracking-wider text-[var(--jp-muted)] border-b border-[var(--jp-border)] bg-black/20">
                    <tr>
                      <th className="py-2.5 px-5">Nombre del Archivo</th>
                      <th className="py-2.5 px-4 w-44">Plataforma</th>
                      <th className="py-2.5 px-4">Descripción</th>
                      <th className="py-2.5 px-4 w-32">Estado</th>
                      <th className="py-2.5 px-4 w-28 text-right">Prioridad</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--jp-border)]">
                    {group.items.map((item) => {
                      const voted = votedIds.includes(item.id);
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-white/[0.02] transition-colors"
                        >
                          <td className="py-3 px-5 font-semibold text-white">
                            {item.fileName}
                          </td>
                          <td className="py-3 px-4 text-xs font-mono-code text-sky-300">
                            {item.platform}
                          </td>
                          <td className="py-3 px-4 text-xs sm:text-sm text-gray-300">
                            {item.description || "—"}
                          </td>
                          <td className="py-3 px-4">{renderStatus(item.status)}</td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleVote(item.id)}
                              disabled={voted}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono-code border transition-colors cursor-pointer ${
                                voted
                                  ? "bg-[var(--jp-primary)]/20 border-[var(--jp-primary)] text-white"
                                  : "border-[var(--jp-border)] bg-white/5 hover:border-[var(--jp-primary)] text-gray-200"
                              }`}
                            >
                              <ThumbsUp className="w-3 h-3" />
                              <span>{item.votesCount}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
