"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Crown, ExternalLink, Plus, Star, Trash2 } from "lucide-react";
import { formatCents, formatDateEs } from "@/lib/utils";
import type { SafeUser } from "@/lib/auth";

interface ReportRow {
  id: number;
  postTitle: string;
  postSlug: string;
  hostLabel: string | null;
  reporterName: string;
  reason: string;
  message: string;
  status: "open" | "resolved" | "dismissed";
  adminNote: string | null;
  createdAt: string;
}

export function AdminReportsTab({
  onNotify,
  onCountChange,
}: {
  onNotify: (msg: string, type?: "ok" | "err") => void;
  onCountChange?: () => void;
}) {
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [filter, setFilter] = useState("all");

  const load = async () => {
    const res = await fetch("/api/admin/reports");
    if (res.ok) {
      const data = await res.json();
      setReports(data.reports ?? []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const setStatus = async (
    id: number,
    status: "open" | "resolved" | "dismissed"
  ) => {
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setReports((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      );
      onNotify("Reporte actualizado.");
      onCountChange?.();
    }
  };

  const remove = async (id: number) => {
    await fetch(`/api/admin/reports?id=${id}`, { method: "DELETE" });
    setReports((prev) => prev.filter((r) => r.id !== id));
    onNotify("Reporte eliminado.");
    onCountChange?.();
  };

  const visible =
    filter === "all" ? reports : reports.filter((r) => r.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display font-bold text-2xl text-white">
          Reportes de Links Caídos ({reports.length})
        </h2>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="jp-input px-3 py-2 text-xs"
        >
          <option value="all">Todos</option>
          <option value="open">Pendientes</option>
          <option value="resolved">Resueltos</option>
          <option value="dismissed">Descartados</option>
        </select>
      </div>

      {visible.length === 0 ? (
        <div className="jp-card p-10 text-center text-sm text-[var(--jp-muted)]">
          No hay reportes en esta vista.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((r) => (
            <div key={r.id} className="jp-card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      r.status === "open"
                        ? "bg-red-500/20 text-red-300 border border-red-500/35"
                        : r.status === "resolved"
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                        : "bg-white/10 text-gray-400"
                    }`}
                  >
                    {r.status === "open"
                      ? "Pendiente"
                      : r.status === "resolved"
                      ? "Resuelto"
                      : "Descartado"}
                  </span>
                  <span className="font-bold text-white text-sm">
                    {r.postTitle}
                  </span>
                  {r.hostLabel ? (
                    <span className="text-xs font-mono-code text-amber-300">
                      · {r.hostLabel}
                    </span>
                  ) : null}
                </div>
                <span className="text-xs text-[var(--jp-muted)]">
                  {r.reporterName} · {formatDateEs(r.createdAt)}
                </span>
              </div>

              <p className="text-sm text-gray-200">{r.message}</p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--jp-border)]">
                <span className="text-xs text-[var(--jp-muted)]">
                  Motivo: <strong className="text-gray-300">{r.reason}</strong>
                </span>
                <div className="flex items-center gap-2">
                  {r.postSlug ? (
                    <Link
                      href={`/publicacion/${r.postSlug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/10 text-xs text-white"
                    >
                      Ver post <ExternalLink className="w-3 h-3" />
                    </Link>
                  ) : null}
                  {r.status !== "resolved" ? (
                    <button
                      type="button"
                      onClick={() => setStatus(r.id, "resolved")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Resolver
                    </button>
                  ) : null}
                  {r.status === "open" ? (
                    <button
                      type="button"
                      onClick={() => setStatus(r.id, "dismissed")}
                      className="px-2.5 py-1 rounded bg-white/5 text-gray-300 text-xs cursor-pointer"
                    >
                      Descartar
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => remove(r.id)}
                    className="p-1.5 text-red-400 hover:bg-red-500/15 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface MessageRow {
  id: number;
  name: string;
  contact: string;
  message: string;
  status: "unread" | "read" | "replied";
  adminNote: string | null;
  createdAt: string;
}

export function AdminMessagesTab({
  onNotify,
  onCountChange,
}: {
  onNotify: (msg: string, type?: "ok" | "err") => void;
  onCountChange?: () => void;
}) {
  const [messages, setMessages] = useState<MessageRow[]>([]);

  const load = async () => {
    const res = await fetch("/api/admin/messages");
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages ?? []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const setStatus = async (id: number, status: "unread" | "read" | "replied") => {
    const res = await fetch("/api/admin/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status } : m))
      );
      onNotify("Estado del mensaje actualizado.");
      onCountChange?.();
    }
  };

  const remove = async (id: number) => {
    await fetch(`/api/admin/messages?id=${id}`, { method: "DELETE" });
    setMessages((prev) => prev.filter((m) => m.id !== id));
    onNotify("Mensaje eliminado.");
    onCountChange?.();
  };

  return (
    <div className="space-y-5">
      <h2 className="font-display font-bold text-2xl text-white">
        Mensajes de Contacto ({messages.length})
      </h2>

      {messages.length === 0 ? (
        <div className="jp-card p-10 text-center text-sm text-[var(--jp-muted)]">
          No hay mensajes recibidos todavía.
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`jp-card p-5 space-y-2.5 ${
                m.status === "unread" ? "border-[var(--jp-primary)]/60" : ""
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-white text-sm">{m.name}</span>{" "}
                  <span className="text-xs font-mono-code text-sky-300 ml-2">
                    {m.contact}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[var(--jp-muted)]">
                    {formatDateEs(m.createdAt)}
                  </span>
                  <select
                    value={m.status}
                    onChange={(e) =>
                      setStatus(
                        m.id,
                        e.target.value as "unread" | "read" | "replied"
                      )
                    }
                    className="jp-input px-2 py-1 text-xs"
                  >
                    <option value="unread">Sin leer</option>
                    <option value="read">Leído</option>
                    <option value="replied">Respondido</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => remove(m.id)}
                    className="p-1.5 text-red-400 hover:bg-red-500/15 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-sm text-gray-200 whitespace-pre-line">
                {m.message}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface ReviewRow {
  id: number;
  authorName: string;
  rating: number;
  comment: string;
  postTitle: string;
  postSlug: string;
  createdAt: string;
}

export function AdminReviewsTab({
  onNotify,
}: {
  onNotify: (msg: string, type?: "ok" | "err") => void;
}) {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);

  useEffect(() => {
    fetch("/api/admin/reviews")
      .then((r) => (r.ok ? r.json() : { reviews: [] }))
      .then((d) => setReviews(d.reviews ?? []));
  }, []);

  const remove = async (id: number) => {
    await fetch(`/api/admin/reviews?id=${id}`, { method: "DELETE" });
    setReviews((prev) => prev.filter((r) => r.id !== id));
    onNotify("Opinión eliminada.");
  };

  return (
    <div className="space-y-5">
      <h2 className="font-display font-bold text-2xl text-white">
        Moderación de Opiniones ({reviews.length})
      </h2>
      <div className="space-y-3">
        {reviews.map((r) => (
          <div
            key={r.id}
            className="jp-card p-4 flex items-start justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <strong className="text-white">{r.authorName}</strong>
                <span className="inline-flex items-center gap-0.5 text-amber-400 font-bold">
                  <Star className="w-3 h-3 fill-current" /> {r.rating}/5
                </span>
                <span className="text-[var(--jp-muted)]">en</span>
                <Link
                  href={`/publicacion/${r.postSlug}`}
                  target="_blank"
                  className="text-sky-300 hover:underline"
                >
                  {r.postTitle}
                </Link>
                <span className="text-[var(--jp-muted)]">
                  · {formatDateEs(r.createdAt)}
                </span>
              </div>
              <p className="text-sm text-gray-200">{r.comment}</p>
            </div>
            <button
              type="button"
              onClick={() => remove(r.id)}
              className="p-1.5 text-red-400 hover:bg-red-500/15 rounded cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminUsersTab({
  onNotify,
}: {
  onNotify: (msg: string, type?: "ok" | "err") => void;
}) {
  const [users, setUsers] = useState<SafeUser[]>([]);

  const load = async () => {
    const res = await fetch("/api/admin/users");
    if (res.ok) {
      const d = await res.json();
      setUsers(d.users ?? []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const patchUser = async (
    id: number,
    payload: Record<string, unknown>,
    msg: string
  ) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    const data = await res.json();
    if (res.ok) {
      setUsers((prev) => prev.map((u) => (u.id === id ? data.user : u)));
      onNotify(msg);
    } else {
      onNotify(data.error || "Error", "err");
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display font-bold text-2xl text-white">
          Usuarios, Donadores y VIP ({users.length})
        </h2>
        <p className="text-xs text-[var(--jp-muted)]">
          Asigna créditos de descarga, activa suscripciones VIP o cambia roles directamente.
        </p>
      </div>

      <div className="jp-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-black/25 text-[var(--jp-muted)] uppercase border-b border-[var(--jp-border)]">
            <tr>
              <th className="py-2.5 px-4">Usuario / Email</th>
              <th className="py-2.5 px-3">Rol</th>
              <th className="py-2.5 px-3">Plan VIP</th>
              <th className="py-2.5 px-3">Créditos</th>
              <th className="py-2.5 px-3">Total Donado</th>
              <th className="py-2.5 px-4 text-right">Acciones Rápidas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--jp-border)]">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-white/[0.02]">
                <td className="py-3 px-4">
                  <p className="font-bold text-white">{u.username}</p>
                  <p className="text-[11px] text-[var(--jp-muted)]">{u.email}</p>
                </td>
                <td className="py-3 px-3">
                  <select
                    value={u.role}
                    onChange={(e) =>
                      patchUser(
                        u.id,
                        { role: e.target.value },
                        `Rol de ${u.username} actualizado.`
                      )
                    }
                    className="jp-input px-2 py-1 text-xs"
                  >
                    <option value="visitor">Visitante</option>
                    <option value="donor">Donador</option>
                    <option value="vip">VIP</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td className="py-3 px-3">
                  <select
                    value={u.vipPlan || "none"}
                    onChange={(e) =>
                      patchUser(
                        u.id,
                        {
                          vipPlan: e.target.value,
                          ...(e.target.value !== "none" && u.role !== "admin"
                            ? { role: "vip" }
                            : {}),
                        },
                        `Plan VIP de ${u.username} actualizado.`
                      )
                    }
                    className="jp-input px-2 py-1 text-xs"
                  >
                    <option value="none">Ninguno</option>
                    <option value="monthly">Mensual</option>
                    <option value="yearly">Anual</option>
                    <option value="lifetime">De por Vida</option>
                  </select>
                </td>
                <td className="py-3 px-3 font-mono-code font-bold text-emerald-300">
                  {u.downloadCredits}
                </td>
                <td className="py-3 px-3 font-mono-code text-amber-300">
                  {formatCents(u.totalDonatedCents)}
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        patchUser(
                          u.id,
                          {
                            addCredits: 10,
                            ...(u.role === "visitor" ? { role: "donor" } : {}),
                          },
                          `+10 créditos otorgados a ${u.username}.`
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 font-semibold cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> 10 cr.
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patchUser(
                          u.id,
                          { role: u.role === "admin" ? "admin" : "vip", vipPlan: "lifetime" },
                          `${u.username} ahora es VIP De por Vida.`
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 font-semibold cursor-pointer"
                    >
                      <Crown className="w-3 h-3" /> VIP ∞
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
