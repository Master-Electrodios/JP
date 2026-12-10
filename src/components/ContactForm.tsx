"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";

export function ContactForm() {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, contact, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo enviar el mensaje.");
        return;
      }
      setSuccessMessage(
        data.message ||
          "Gracias por tu comentario, en breve te daremos una respuesta."
      );
      setName("");
      setContact("");
      setMessage("");
    } catch {
      setError("Error de conexión. Intenta nuevamente.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="jp-card p-6 sm:p-8 space-y-6">
      {successMessage ? (
        <div className="p-6 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
          <p className="font-display font-bold text-lg text-white">
            {successMessage}
          </p>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
          >
            Enviar otro mensaje
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="contact-name"
              className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1.5"
            >
              Nombre
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Escribe tu nombre o apodo"
              className="jp-input w-full px-4 py-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="contact-channel"
              className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1.5"
            >
              Email o WhatsApp
            </label>
            <input
              id="contact-channel"
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Ej. tucorreo@ejemplo.com o +54 9 11 1234-5678"
              className="jp-input w-full px-4 py-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1.5"
            >
              ¿Qué necesitas?
            </label>
            <textarea
              id="contact-message"
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Solicita un juego o programa, consulta sobre tu cuenta VIP/Donador o déjanos una sugerencia..."
              className="jp-input w-full px-4 py-3 text-sm resize-y"
            />
          </div>

          {error ? (
            <p className="text-xs p-3 rounded-lg bg-red-500/10 border border-red-500/35 text-red-300">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="jp-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{busy ? "Enviando..." : "Enviar"}</span>
          </button>
        </form>
      )}
    </div>
  );
}
