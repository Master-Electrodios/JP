"use client";
import { useCallback, useEffect, useState } from "react";
import { ArrowDownToLine, BookOpen, Check, CircleHelp, Database, Globe, HardDrive, Layers3, RefreshCw, Server } from "lucide-react";

type Status = { site: string; production: boolean; db: { version: string; dedicated: boolean; journal: boolean }; writable: boolean; hasArchive: boolean; checkedAt: string };
export function AdminDeploymentTab() {
  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);setError("");
    try { const r=await fetch("/api/admin/deployment",{cache:"no-store"}); if(!r.ok) throw Error(); setStatus(await r.json()); }
    catch {setError("No se pudo consultar el entorno. Comprueba tu sesión y vuelve a intentarlo.");} finally {setLoading(false);}
  },[]);
  useEffect(()=>{void load()},[load]);
  const cards = status ? [
    { label:"PostgreSQL", value:status.db.version, detail:status.db.dedicated ? "Base y rol dedicados" : "Base del entorno actual", icon:Database },
    { label:"Migraciones", value:status.db.journal ? "Versionadas" : "Sin historial", detail:status.db.journal ? "Historial de producción presente" : "La vista previa usa esquema local", icon:Layers3 },
    { label:"Subidas", value:status.writable ? "Escritura disponible" : "Por comprobar", detail:"Comprueba la persistencia al redesplegar", icon:HardDrive },
  ] : [];
  return <section className="space-y-6"><div className="flex items-center justify-between gap-3"><div><p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--jp-primary)] mb-2">Operaciones</p><h2 className="font-display text-3xl font-bold tracking-tight">Centro de despliegue</h2></div><button type="button" disabled={loading} onClick={load} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--jp-border)] text-xs font-semibold"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/> Actualizar</button></div>
    {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
    <div className="jp-card overflow-hidden relative p-6 sm:p-8" style={{backgroundImage:"linear-gradient(90deg,rgba(16,17,22,.98) 15%,rgba(16,17,22,.8) 65%,rgba(16,17,22,.25)), url('/images/hero-vault.jpg')",backgroundSize:"cover",backgroundPosition:"center"}}><div className="text-xs inline-flex items-center gap-2 text-amber-300"><Server size={15}/> Destino configurado</div><h3 className="font-display text-2xl sm:text-4xl font-bold mt-2">{status ? new URL(status.site).hostname : "juegospirata.com"}</h3><p className="text-sm text-gray-300 mt-2">Hostinger KVM1 · Ubuntu 24.04 · Coolify</p><div className="mt-5 inline-flex gap-2 items-center rounded-full border border-white/15 bg-black/20 px-3 py-1 text-xs"><Globe size={12}/>{!status ? "Comprobando el entorno…" : status.production ? "Contenedor de producción" : "Vista previa local"}</div></div>
    <div className="grid gap-3 sm:grid-cols-3">{cards.map(c=><div key={c.label} className="jp-card p-4"><div className="flex items-center gap-2 text-gray-400 text-xs"><c.icon size={15}/>{c.label}</div><p className="mt-2 font-display font-bold text-lg">{c.value}</p><p className="mt-1 text-[11px] text-gray-400">{c.detail}</p></div>)}</div>
    <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]"><article className="jp-card p-5"><h3 className="font-display text-lg font-bold">Ruta de publicación</h3><ol className="mt-4 space-y-4">{[["Preparar la base", "Usa una instancia existente: base juegospirata y rol exclusivo jp_app."],["Construir fuera del VPS", "GitHub Actions prueba y publica la imagen. Copia su referencia JP_IMAGE."],["Configurar Coolify", "Importa el Compose, conecta la red privada y configura las variables del primer arranque."],["Verificar el dominio", "Asigna HTTPS a jp-web:3000, revisa DNS y comprueba /api/health."]].map(([t,d],i)=><li key={t} className="flex gap-3"><span className="font-mono-code text-xs text-[var(--jp-primary)] pt-0.5">0{i+1}</span><div><strong className="text-sm">{t}</strong><p className="text-xs text-gray-400 mt-1 leading-relaxed">{d}</p></div></li>)}</ol></article><aside className="jp-card p-5 self-start space-y-4"><BookOpen size={21} className="text-amber-400"/><div><h3 className="font-display text-lg font-bold">Kit de despliegue</h3><p className="text-xs leading-relaxed text-gray-400 mt-2">Archivos para el operador. No incluyen tu base de datos, mensajes, contraseñas ni imágenes subidas.</p></div><div className="space-y-2">{[["guia","Guía paso a paso"],["compose","Docker Compose"],...(status?.hasArchive ? [["proyecto","Proyecto completo (.zip)"]] : [])].map(([id,label])=><a key={id} className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2.5 text-xs font-semibold hover:bg-white/10" href={`/api/admin/deployment/files/${id}`} download>{label}<ArrowDownToLine size={14}/></a>)}</div><p className="text-[11px] text-gray-400 flex items-start gap-2"><CircleHelp size={13} className="shrink-0"/>Este panel no modifica tu VPS ni configura DNS.</p></aside></div>
    {status && <p className="text-xs text-gray-400 inline-flex items-center gap-2"><Check size={13}/> Última consulta: {new Date(status.checkedAt).toLocaleTimeString("es")}. Datos del contenedor; no son métricas del VPS.</p>}
  </section>;
}
