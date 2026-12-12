"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Cpu,
  Crown,
  Download,
  ExternalLink,
  Film,
  Flag,
  Gamepad2,
  Image as ImageIcon,
  Info,
  Lock,
  MessageSquare,
  Play,
  Star,
  Unlock,
  Wrench,
  X,
} from "lucide-react";
import type { SafeUser } from "@/lib/auth";
import { REPORT_REASONS, type PostRequirements } from "@/lib/constants";
import { formatDateEs, isSafeUrl, toEmbedUrl } from "@/lib/utils";

interface VisitorLink {
  id: number;
  tier: "visitor";
  hostName: string;
  label: string;
  url: string;
  clicksCount: number;
}

interface PremiumLink {
  id: number;
  tier: "premium";
  hostName: string;
  label: string;
  clicksCount: number;
}

interface ReviewItem {
  id: number;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface PostDetailData {
  id: number;
  slug: string;
  title: string;
  description: string;
  requirements: PostRequirements;
  gallery: string[];
  trailerUrl: string | null;
  gameplayUrl: string | null;
  downloadTutorialUrl: string | null;
  downloadInstructions: string | null;
  installTutorialUrl: string | null;
  installInstructions: string | null;
  visitorLinks: VisitorLink[];
  premiumLinks: PremiumLink[];
  avgRating: number;
  reviews: ReviewItem[];
}

export function PostDetailClient({
  post,
  initialUser,
  visitorLinksLabel,
  visitorLinksNote,
  premiumLinksLabel,
  premiumLinksNote,
  creditsPerDollar,
}: {
  post: PostDetailData;
  initialUser: SafeUser | null;
  visitorLinksLabel: string;
  visitorLinksNote: string;
  premiumLinksLabel: string;
  premiumLinksNote: string;
  creditsPerDollar: number;
}) {
  const [userCredits, setUserCredits] = useState<number>(
    initialUser?.downloadCredits ?? 0
  );
  const [unlockedUrls, setUnlockedUrls] = useState<Record<number, string>>({});
  const [loadingLinkId, setLoadingLinkId] = useState<number | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<{
    type: "success" | "error";
    text: string;
    code?: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Content tabs
  const [activeTab, setActiveTab] = useState<
    "descripcion" | "requisitos" | "galeria" | "videos" | "tutoriales"
  >("descripcion");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Reviews
  const [reviewsList, setReviewsList] = useState<ReviewItem[]>(post.reviews);
  const [authorName, setAuthorName] = useState(initialUser?.username ?? "");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewMsg, setReviewMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Report modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportLinkId, setReportLinkId] = useState<string>("");
  const [reportReason, setReportReason] = useState<string>("link_caido");
  const [reporterName, setReporterName] = useState(initialUser?.username ?? "");
  const [reportMessage, setReportMessage] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const [reportFeedback, setReportFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const avgRating =
    reviewsList.length > 0
      ? Number(
          (
            reviewsList.reduce((acc, r) => acc + r.rating, 0) /
            reviewsList.length
          ).toFixed(1)
        )
      : 0;

  const handleUnlockLink = async (linkId: number, tier: "visitor" | "premium") => {
    setLoadingLinkId(linkId);
    setDownloadNotice(null);
    try {
      const res = await fetch(`/api/downloads/${linkId}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setDownloadNotice({
          type: "error",
          text: data.error || "No se pudo abrir el enlace.",
          code: data.code,
        });
        return;
      }

      setUnlockedUrls((prev) => ({ ...prev, [linkId]: data.url }));
      if (typeof data.creditsRemaining === "number") {
        setUserCredits(data.creditsRemaining);
      }
      setDownloadNotice({
        type: "success",
        text:
          data.message ||
          (tier === "visitor"
            ? `Enlace de ${data.hostName} listo para abrir.`
            : `Enlace directo de ${data.hostName} desbloqueado.`),
      });
    } catch {
      setDownloadNotice({
        type: "error",
        text: "Error de conexión al solicitar el enlace.",
      });
    } finally {
      setLoadingLinkId(null);
    }
  };

  const handleCopyUrl = async (id: number, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // fallback
    }
  };

  const openReportFor = (linkId?: number) => {
    setReportLinkId(linkId ? String(linkId) : "");
    setReportFeedback(null);
    setReportMessage("");
    setReportOpen(true);
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportBusy(true);
    setReportFeedback(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postId: post.id,
          linkId: reportLinkId ? Number(reportLinkId) : null,
          reporterName,
          reason: reportReason,
          message: reportMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReportFeedback({
          type: "err",
          text: data.error || "No se pudo enviar el reporte.",
        });
        return;
      }
      setReportFeedback({
        type: "ok",
        text: data.message,
      });
      setReportMessage("");
    } catch {
      setReportFeedback({
        type: "err",
        text: "Error de red al enviar el reporte.",
      });
    } finally {
      setReportBusy(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewBusy(true);
    setReviewMsg(null);
    try {
      const res = await fetch(`/api/posts/${post.slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorName, rating, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewMsg({
          type: "err",
          text: data.error || "No se pudo publicar tu opinión.",
        });
        return;
      }
      setReviewsList((prev) => [data.review, ...prev]);
      setComment("");
      setReviewMsg({
        type: "ok",
        text: "¡Gracias! Tu opinión y calificación han sido publicadas.",
      });
    } catch {
      setReviewMsg({
        type: "err",
        text: "Error de conexión al enviar tu opinión.",
      });
    } finally {
      setReviewBusy(false);
    }
  };

  const reqRows = [
    { label: "Sistema Operativo", value: post.requirements.os },
    { label: "Procesador", value: post.requirements.processor },
    { label: "Memoria RAM", value: post.requirements.ram },
    { label: "Gráficos", value: post.requirements.graphics },
    { label: "DirectX / API", value: post.requirements.directx },
    { label: "Almacenamiento", value: post.requirements.storage },
    { label: "Notas Adicionales", value: post.requirements.notes },
  ].filter((r) => r.value && r.value.trim().length > 0);

  const trailerEmbed = toEmbedUrl(post.trailerUrl);
  const gameplayEmbed = toEmbedUrl(post.gameplayUrl);
  const dlTutorialEmbed = toEmbedUrl(post.downloadTutorialUrl);
  const installTutorialEmbed = toEmbedUrl(post.installTutorialUrl);

  const allLinksForReport = [
    ...post.visitorLinks.map((l) => ({
      id: l.id,
      label: `${l.hostName} (Visitante)`,
    })),
    ...post.premiumLinks.map((l) => ({
      id: l.id,
      label: `${l.hostName} (VIP / Donador)`,
    })),
  ];

  return (
    <div className="space-y-10">
      {/* Dual Download Link Section */}
      <section id="descargas" className="space-y-4 scroll-mt-28">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold text-2xl text-white flex items-center gap-2">
            <Download className="w-6 h-6 text-[var(--jp-primary)]" />
            <span>Enlaces de Descarga</span>
          </h2>
          <button
            type="button"
            onClick={() => openReportFor()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Reportar link caído o problema</span>
          </button>
        </div>

        {downloadNotice ? (
          <div
            className={`p-4 rounded-xl border text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              downloadNotice.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-200"
                : "bg-red-500/10 border-red-500/35 text-red-200"
            }`}
          >
            <span>{downloadNotice.text}</span>
            {downloadNotice.code === "AUTH_REQUIRED" ? (
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href="/cuenta"
                  className="px-3 py-1.5 rounded-lg bg-white text-black text-xs font-bold"
                >
                  Iniciar Sesión
                </Link>
                <Link
                  href="/vip"
                  className="jp-btn-vip px-3 py-1.5 rounded-lg text-xs font-bold"
                >
                  Ver Planes VIP
                </Link>
              </div>
            ) : downloadNotice.code === "NO_CREDITS" ? (
              <Link
                href="/vip"
                className="jp-btn-vip px-3.5 py-1.5 rounded-lg text-xs font-bold shrink-0"
              >
                Donar ($1 = {creditsPerDollar} juegos)
              </Link>
            ) : null}
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* VISITOR LINKS */}
          <div className="jp-card overflow-hidden flex flex-col">
            <div className="p-4 sm:p-5 border-b border-[var(--jp-border)] bg-white/[0.02]">
              <div className="flex items-center justify-between gap-2 mb-1">
                <h3 className="font-display font-bold text-lg text-white">
                  {visitorLinksLabel}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/10 text-gray-200">
                  Gratis / Visitante
                </span>
              </div>
              <p className="text-xs text-[var(--jp-muted)] leading-relaxed">
                {visitorLinksNote}
              </p>
            </div>

            <div className="p-4 sm:p-5 space-y-2.5 flex-1">
              {post.visitorLinks.length === 0 ? (
                <p className="text-sm text-[var(--jp-muted)] py-4 text-center">
                  No hay enlaces de visitante registrados aún.
                </p>
              ) : (
                post.visitorLinks.map((link) => {
                  const unlocked = unlockedUrls[link.id];
                  const isPlay =
                    link.hostName === "Jugar" && isSafeUrl(link.url);
                  return (
                    <div
                      key={link.id}
                      className="rounded-lg border border-[var(--jp-border)] bg-[#0d0f14] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-white">
                            {link.hostName}
                          </p>
                          <p className="text-[11px] text-[var(--jp-muted)] truncate">
                            {link.label ||
                              (isPlay
                                ? "Jugar ahora en el navegador"
                                : "Enlace limitado / con publicidad")}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openReportFor(link.id)}
                            title="Reportar este enlace"
                            className="p-2 rounded-lg border border-[var(--jp-border)] text-[var(--jp-muted)] hover:text-red-400 hover:border-red-500/40 transition-colors cursor-pointer"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                          </button>
                          {isPlay ? (
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 text-xs font-bold transition-colors"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>Jugar</span>
                            </a>
                          ) : (
                            <button
                              type="button"
                              disabled={loadingLinkId === link.id}
                              onClick={() => handleUnlockLink(link.id, "visitor")}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>
                                {loadingLinkId === link.id ? "Cargando..." : "Descargar"}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>

                      {unlocked ? (
                        <div className="flex items-center gap-2 pt-2 border-t border-[var(--jp-border)]">
                          <input
                            type="text"
                            readOnly
                            value={unlocked}
                            className="flex-1 bg-black/50 border border-[var(--jp-border)] rounded px-2.5 py-1 text-[11px] font-mono-code text-gray-200"
                          />
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(link.id, unlocked)}
                            className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedId === link.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" /> Copiado
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" /> Copiar
                              </>
                            )}
                          </button>
                          <a
                            href={unlocked}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded bg-[var(--jp-primary)] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            Abrir <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* PREMIUM / VIP / DONOR LINKS */}
          <div
            className="jp-card overflow-hidden flex flex-col"
            style={{
              borderColor: "rgba(245, 158, 11, 0.45)",
              background:
                "linear-gradient(180deg, rgba(245,158,11,0.08) 0%, var(--jp-surface) 38%)",
            }}
          >
            <div className="p-4 sm:p-5 border-b border-amber-500/25">
              <div className="flex items-center justify-between gap-2 mb-1">
                <h3 className="font-display font-bold text-lg text-amber-300 flex items-center gap-2">
                  <Crown className="w-5 h-5 text-amber-400" />
                  <span>{premiumLinksLabel}</span>
                </h3>
                {initialUser?.isVipActive ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/25 text-amber-200 border border-amber-400/40">
                    VIP Ilimitado
                  </span>
                ) : initialUser ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono-code font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/35">
                    {userCredits} créditos
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    Directo sin límites
                  </span>
                )}
              </div>
              <p className="text-xs text-amber-100/75 leading-relaxed">
                {premiumLinksNote}
              </p>
            </div>

            <div className="p-4 sm:p-5 space-y-2.5 flex-1">
              {post.premiumLinks.length === 0 ? (
                <p className="text-sm text-[var(--jp-muted)] py-4 text-center">
                  No hay enlaces premium registrados aún.
                </p>
              ) : (
                post.premiumLinks.map((link) => {
                  const unlocked = unlockedUrls[link.id];
                  const canAccess =
                    Boolean(initialUser?.isVipActive) ||
                    (Boolean(initialUser) && userCredits > 0);
                  return (
                    <div
                      key={link.id}
                      className="rounded-lg border border-amber-500/25 bg-[#0e0f13] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-white flex items-center gap-1.5">
                            <span>{link.hostName}</span>
                            <span className="text-[10px] font-bold text-emerald-400">
                              DIRECTO
                            </span>
                          </p>
                          <p className="text-[11px] text-[var(--jp-muted)] truncate">
                            {link.label || "Sin publicidad · Máxima velocidad"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openReportFor(link.id)}
                            title="Reportar este enlace"
                            className="p-2 rounded-lg border border-[var(--jp-border)] text-[var(--jp-muted)] hover:text-red-400 hover:border-red-500/40 transition-colors cursor-pointer"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={loadingLinkId === link.id}
                            onClick={() => handleUnlockLink(link.id, "premium")}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                              canAccess || unlocked
                                ? "jp-btn-vip"
                                : "bg-amber-500/15 border border-amber-500/35 text-amber-300 hover:bg-amber-500/25"
                            }`}
                          >
                            {unlocked ? (
                              <Unlock className="w-3.5 h-3.5" />
                            ) : canAccess ? (
                              <Download className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {loadingLinkId === link.id
                                ? "Verificando..."
                                : unlocked
                                ? "Desbloqueado"
                                : initialUser?.isVipActive
                                ? "Link Directo"
                                : canAccess
                                ? "Usar 1 Crédito"
                                : "Solo VIP/Donador"}
                            </span>
                          </button>
                        </div>
                      </div>

                      {unlocked ? (
                        <div className="flex items-center gap-2 pt-2 border-t border-amber-500/25">
                          <input
                            type="text"
                            readOnly
                            value={unlocked}
                            className="flex-1 bg-black/60 border border-amber-500/30 rounded px-2.5 py-1 text-[11px] font-mono-code text-amber-200"
                          />
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(link.id, unlocked)}
                            className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedId === link.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" /> Copiado
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" /> Copiar
                              </>
                            )}
                          </button>
                          <a
                            href={unlocked}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="jp-btn-vip px-2.5 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            Abrir <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}

              {!initialUser?.isVipActive ? (
                <div className="pt-2">
                  <Link
                    href="/vip"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-xs font-bold transition-colors"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-400" />
                    <span>
                      Donar desde $1 USD ({creditsPerDollar} juegos) o hacerme VIP Ilimitado →
                    </span>
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Tabs: Descripción, Requisitos, Galería, Videos (Trailer & Gameplay), Tutoriales (Descarga e Instalación) */}
      <section className="jp-card overflow-hidden">
        <div className="flex items-center overflow-x-auto no-scrollbar border-b border-[var(--jp-border)] bg-black/25 px-2 pt-2 gap-1">
          {[
            { id: "descripcion", label: "Descripción", icon: Info },
            { id: "requisitos", label: "Requisitos del Sistema", icon: Cpu },
            {
              id: "galeria",
              label: `Galería (${post.gallery.length})`,
              icon: ImageIcon,
            },
            { id: "videos", label: "Trailer & Gameplay", icon: Film },
            {
              id: "tutoriales",
              label: "Cómo Descargar e Instalar",
              icon: BookOpen,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  setActiveTab(
                    tab.id as
                      | "descripcion"
                      | "requisitos"
                      | "galeria"
                      | "videos"
                      | "tutoriales"
                  )
                }
                className={`inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  active
                    ? "border-[var(--jp-primary)] text-white bg-white/[0.03]"
                    : "border-transparent text-[var(--jp-muted)] hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 sm:p-7">
          {activeTab === "descripcion" ? (
            <div className="space-y-4 text-sm sm:text-base text-gray-200 leading-relaxed whitespace-pre-line">
              {post.description}
            </div>
          ) : null}

          {activeTab === "requisitos" ? (
            <div className="space-y-4">
              <h3 className="font-display font-bold text-lg text-white">
                Requisitos Técnicos
              </h3>
              {reqRows.length === 0 ? (
                <p className="text-sm text-[var(--jp-muted)]">
                  No se especificaron requisitos adicionales para esta publicación.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[var(--jp-border)]">
                  <table className="w-full text-sm text-left">
                    <tbody className="divide-y divide-[var(--jp-border)]">
                      {reqRows.map((row) => (
                        <tr key={row.label} className="hover:bg-white/[0.02]">
                          <th className="py-3 px-4 font-semibold text-gray-300 bg-black/30 w-48 sm:w-56">
                            {row.label}
                          </th>
                          <td className="py-3 px-4 text-white font-mono-code text-xs sm:text-sm">
                            {row.value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {activeTab === "galeria" ? (
            <div className="space-y-4">
              <h3 className="font-display font-bold text-lg text-white">
                Galería de Imágenes
              </h3>
              {post.gallery.length === 0 ? (
                <p className="text-sm text-[var(--jp-muted)]">
                  Esta publicación aún no contiene imágenes adicionales en la galería.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {post.gallery.map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="group relative aspect-video rounded-xl overflow-hidden border border-[var(--jp-border)] bg-black cursor-pointer"
                    >
                      <img
                        src={img}
                        alt={`${post.title} captura ${idx + 1}`}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                        <span className="opacity-0 group-hover:opacity-100 text-xs font-bold px-3 py-1.5 rounded-full bg-black/80 text-white transition-opacity">
                          Ver imagen {idx + 1}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {activeTab === "videos" ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                  <Film className="w-4 h-4 text-[var(--jp-primary)]" />
                  <span>Video Trailer</span>
                </h3>
                {trailerEmbed ? (
                  <div className="aspect-video rounded-xl overflow-hidden border border-[var(--jp-border)] bg-black">
                    <iframe
                      src={trailerEmbed}
                      title={`Trailer de ${post.title}`}
                      className="w-full h-full"
                      allowFullScreen
                    />
                  </div>
                ) : post.trailerUrl ? (
                  <a
                    href={post.trailerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 text-sm text-white hover:bg-white/20"
                  >
                    Ver Video Trailer <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <div className="aspect-video rounded-xl border border-dashed border-[var(--jp-border)] flex items-center justify-center text-sm text-[var(--jp-muted)]">
                    Sin video trailer asignado todavía.
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                  <Gamepad2 className="w-4 h-4 text-amber-400" />
                  <span>Video Gameplay</span>
                </h3>
                {gameplayEmbed ? (
                  <div className="aspect-video rounded-xl overflow-hidden border border-[var(--jp-border)] bg-black">
                    <iframe
                      src={gameplayEmbed}
                      title={`Gameplay de ${post.title}`}
                      className="w-full h-full"
                      allowFullScreen
                    />
                  </div>
                ) : post.gameplayUrl ? (
                  <a
                    href={post.gameplayUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 text-sm text-white hover:bg-white/20"
                  >
                    Ver Video Gameplay <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <div className="aspect-video rounded-xl border border-dashed border-[var(--jp-border)] flex items-center justify-center text-sm text-[var(--jp-muted)]">
                    Sin video gameplay asignado todavía.
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {activeTab === "tutoriales" ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Download Tutorial */}
              <div className="space-y-3 rounded-xl border border-[var(--jp-border)] bg-black/25 p-5">
                <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                  <Download className="w-5 h-5 text-[var(--jp-primary)]" />
                  <span>Instrucciones de Descarga</span>
                </h3>
                {dlTutorialEmbed ? (
                  <div className="aspect-video rounded-lg overflow-hidden border border-[var(--jp-border)] bg-black">
                    <iframe
                      src={dlTutorialEmbed}
                      title="Tutorial de descarga"
                      className="w-full h-full"
                      allowFullScreen
                    />
                  </div>
                ) : null}
                <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
                  {post.downloadInstructions ||
                    "Selecciona uno de los enlaces disponibles arriba (Visitante o VIP/Donador) y guarda el archivo completo en tu dispositivo."}
                </p>
              </div>

              {/* Install Tutorial */}
              <div className="space-y-3 rounded-xl border border-[var(--jp-border)] bg-black/25 p-5">
                <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-emerald-400" />
                  <span>Instrucciones de Instalación</span>
                </h3>
                {installTutorialEmbed ? (
                  <div className="aspect-video rounded-lg overflow-hidden border border-[var(--jp-border)] bg-black">
                    <iframe
                      src={installTutorialEmbed}
                      title="Tutorial de instalación"
                      className="w-full h-full"
                      allowFullScreen
                    />
                  </div>
                ) : null}
                <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
                  {post.installInstructions ||
                    "Descomprime el archivo descargado con 7-Zip o WinRAR y sigue el asistente de instalación."}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Opiniones (Reviews & Star Ratings) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 jp-card p-5 sm:p-6 space-y-4 self-start">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[var(--jp-primary)]" />
              <span>Deja tu Opinión</span>
            </h2>
            {reviewsList.length > 0 ? (
              <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-300">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                {avgRating.toFixed(1)} / 5
              </span>
            ) : null}
          </div>

          <form onSubmit={handleSubmitReview} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Tu nombre
              </label>
              <input
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Ej. Carlos_Gamer"
                className="jp-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Calificación
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`${star} estrellas`}
                    className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-gray-600"
                      }`}
                    />
                  </button>
                ))}
                <span className="text-xs text-[var(--jp-muted)] ml-2">
                  {rating} de 5
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Comentario
              </label>
              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Cuéntanos qué te pareció o cómo te funcionó la instalación..."
                className="jp-input w-full px-3.5 py-2.5 text-sm resize-y"
              />
            </div>

            {reviewMsg ? (
              <p
                className={`text-xs p-2.5 rounded-lg border ${
                  reviewMsg.type === "ok"
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                    : "bg-red-500/10 border-red-500/30 text-red-300"
                }`}
              >
                {reviewMsg.text}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={reviewBusy}
              className="jp-btn-primary w-full py-2.5 rounded-lg text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              {reviewBusy ? "Publicando..." : "Publicar Opinión"}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 jp-card p-5 sm:p-6 space-y-4">
          <h3 className="font-display font-bold text-xl text-white">
            Opiniones de la Comunidad ({reviewsList.length})
          </h3>
          {reviewsList.length === 0 ? (
            <p className="text-sm text-[var(--jp-muted)] py-8 text-center">
              Aún no hay comentarios. ¡Sé el primero en dejar tu opinión y calificación!
            </p>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {reviewsList.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-xl border border-[var(--jp-border)] bg-[#0d0f14] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-white">
                      {rev.authorName}
                    </span>
                    <span className="text-xs text-[var(--jp-muted)]">
                      {formatDateEs(rev.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-gray-700"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-gray-300 leading-relaxed">
                    {rev.comment}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Gallery Lightbox */}
      {lightboxIndex !== null && post.gallery[lightboxIndex] ? (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          {post.gallery.length > 1 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex(
                  (lightboxIndex - 1 + post.gallery.length) % post.gallery.length
                );
              }}
              className="absolute left-4 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          ) : null}
          <img
            src={post.gallery[lightboxIndex]}
            alt={`Imagen ${lightboxIndex + 1}`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[90vw] rounded-xl border border-white/15 object-contain"
          />
          {post.gallery.length > 1 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((lightboxIndex + 1) % post.gallery.length);
              }}
              className="absolute right-4 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Report Modal */}
      {reportOpen ? (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setReportOpen(false)}
        >
          <div
            className="jp-card w-full max-w-lg p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-xl text-white flex items-center gap-2">
                <Flag className="w-5 h-5 text-red-400" />
                <span>Reportar Inconveniente</span>
              </h3>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="p-1 text-[var(--jp-muted)] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[var(--jp-muted)]">
              Publicación: <strong className="text-white">{post.title}</strong>. Tu reporte será revisado para verificar y corregir el enlace lo antes posible.
            </p>

            <form onSubmit={handleSubmitReport} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Motivo del reporte
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="jp-input w-full px-3 py-2 text-sm"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Enlace afectado (opcional)
                </label>
                <select
                  value={reportLinkId}
                  onChange={(e) => setReportLinkId(e.target.value)}
                  className="jp-input w-full px-3 py-2 text-sm"
                >
                  <option value="">General / Todos los enlaces</option>
                  {allLinksForReport.map((l) => (
                    <option key={l.id} value={String(l.id)}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Tu nombre (opcional)
                </label>
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="Visitante"
                  className="jp-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Detalles del problema
                </label>
                <textarea
                  rows={3}
                  required
                  value={reportMessage}
                  onChange={(e) => setReportMessage(e.target.value)}
                  placeholder="Indica qué servidor está caído o qué error aparece..."
                  className="jp-input w-full px-3 py-2 text-sm"
                />
              </div>

              {reportFeedback ? (
                <p
                  className={`text-xs p-3 rounded-lg border ${
                    reportFeedback.type === "ok"
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                      : "bg-red-500/10 border-red-500/30 text-red-300"
                  }`}
                >
                  {reportFeedback.text}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[var(--jp-border)] text-sm text-gray-300 hover:text-white cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  disabled={reportBusy}
                  className="jp-btn-primary px-5 py-2 rounded-lg text-sm font-bold cursor-pointer disabled:opacity-50"
                >
                  {reportBusy ? "Enviando..." : "Enviar Reporte"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
