"use client";
import { useCallback, useEffect, useState } from "react";
import { CheckCheck, RefreshCw, ReceiptText } from "lucide-react";
import { formatCents, formatDateEs } from "@/lib/utils";

type RequestRow = { id: number; username: string; description: string; amountCents: number; reference: string; createdAt: string };
export function AdminPaymentsTab({ onNotify }: { onNotify: (message: string, type?: "ok" | "err") => void }) {
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const r = await fetch("/api/admin/payments", { cache: "no-store" }); if (!r.ok) throw Error(); setRows((await r.json()).requests); }
    catch { setError("No se pudieron cargar las solicitudes."); } finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function decide(row: RequestRow, decision: "approve" | "reject") {
    if (!confirm(decision === "approve" ? `¿Has verificado el ingreso de ${formatCents(row.amountCents)} para ${row.username}? Confirmar concede el acceso.` : `¿Rechazar la solicitud de ${row.username} sin conceder acceso?`)) return;
    setBusy(true);
    try { const r = await fetch("/api/admin/payments", { method: "PATCH", headers: {"Content-Type":"application/json"}, body: JSON.stringify({ id: row.id, decision }) }); const result = await r.json(); onNotify(result.message || result.error, r.ok ? "ok" : "err"); await load(); }
    catch { onNotify("No se pudo revisar. Actualiza antes de reintentar.", "err"); } finally { setBusy(false); }
  }
  return <section className="space-y-5">
    <div className="flex items-start justify-between gap-3"><div><p className="text-xs uppercase tracking-widest text-amber-400 mb-2">Verificación manual</p><h2 className="font-display text-2xl font-bold">Solicitudes de pago</h2></div><button type="button" onClick={load} disabled={busy || loading} className="inline-flex items-center gap-2 rounded-lg border border-[var(--jp-border)] px-3 py-2 text-xs"><RefreshCw size={14}/> Actualizar</button></div>
    <div className="jp-card p-4 flex items-start gap-3 text-sm text-gray-300"><ReceiptText className="text-amber-400 shrink-0" size={20}/><p>Comprueba el ingreso en tu cuenta de cobro antes de aprobar. Una referencia o un comprobante por sí solos no confirman un pago.</p></div>
    {loading || error ? <p role="status" className="text-sm text-gray-400">{error || "Consultando solicitudes…"}</p> : !rows.length ? <div className="jp-card p-10 text-center"><CheckCheck className="mx-auto mb-3 text-emerald-400"/><h3 className="font-semibold">No hay solicitudes pendientes</h3><p className="mt-2 text-sm text-gray-400">Las nuevas donaciones, suscripciones y compras aparecerán aquí.</p></div> : rows.map(row => <article key={row.id} className="jp-card p-5 space-y-3"><div className="flex justify-between gap-3"><h3 className="font-semibold">{row.description}</h3><strong className="text-amber-300 whitespace-nowrap">{formatCents(row.amountCents)}</strong></div><p className="text-sm text-gray-400">{row.username} · {formatDateEs(row.createdAt)}</p><p className="text-xs font-mono-code break-all text-gray-300">{row.reference}</p><div className="flex gap-2"><button type="button" disabled={busy} className="rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300" onClick={() => decide(row,"approve")}>Confirmar ingreso</button><button type="button" disabled={busy} className="rounded-lg border border-[var(--jp-border)] px-3 py-2 text-xs" onClick={() => decide(row,"reject")}>Rechazar</button></div></article>)}
  </section>;
}
