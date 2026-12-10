import { Mail, MessageSquare, ShieldCheck } from "lucide-react";
import { ContactForm } from "@/components/ContactForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contacto",
  description: "Envía tus consultas, pedidos de juegos o programas y sugerencias.",
};

export default function ContactPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2 border-b border-[var(--jp-border)] pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--jp-primary)]">
          <Mail className="w-4 h-4" />
          <span>Soporte y Pedidos</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
          Contacto
        </h1>
        <p className="text-sm text-[var(--jp-muted)] max-w-2xl">
          ¿Buscas un juego, programa o aplicación en particular? ¿Tienes dudas sobre tu donación o suscripción VIP? Completa el formulario y te responderemos en breve.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <ContactForm />
        </div>
        <div className="lg:col-span-4 space-y-4">
          <div className="jp-card p-5 space-y-2">
            <MessageSquare className="w-5 h-5 text-[var(--jp-primary)]" />
            <h2 className="font-display font-bold text-white text-base">
              Pedidos y Sugerencias
            </h2>
            <p className="text-xs text-[var(--jp-muted)] leading-relaxed">
              Indica el nombre del juego o programa y la plataforma (Windows, Android, Linux, Navegador o SO) para agregarlo a nuestra lista de próximas subidas.
            </p>
          </div>
          <div className="jp-card p-5 space-y-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="font-display font-bold text-white text-base">
              ¿Un enlace está caído?
            </h2>
            <p className="text-xs text-[var(--jp-muted)] leading-relaxed">
              También puedes usar el botón &ldquo;Reportar link caído&rdquo; directamente dentro de cada publicación para que sepamos exactamente qué servidor verificar.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
