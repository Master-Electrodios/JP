"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, LogOut } from "lucide-react";

export function AdminLoginGate({
  currentUsername,
  isNonAdminLoggedIn,
}: {
  currentUsername?: string;
  isNonAdminLoggedIn?: boolean;
}) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Credenciales inválidas.");
        return;
      }
      if (data.user?.role !== "admin") {
        setError("Esta cuenta no dispone de permisos de acceso.");
        return;
      }
      router.refresh();
    } catch {
      setError("Error de conexión.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#07080b]">
      <div className="jp-card w-full max-w-sm p-7 space-y-5 shadow-2xl">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-[var(--jp-primary)]">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display font-bold text-xl text-white">
            Acceso Restringido
          </h1>
          <p className="text-xs text-[var(--jp-muted)]">
            Introduce tus credenciales autorizadas para continuar.
          </p>
        </div>

        {isNonAdminLoggedIn ? (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-2">
            <p>
              Tienes sesión activa como <strong>{currentUsername}</strong> (sin
              permisos de administrador).
            </p>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-white underline cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Cerrar esa sesión
            </button>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Correo o usuario
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="jp-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Contraseña
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="jp-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          {error ? (
            <p className="text-xs p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="jp-btn-primary w-full py-2.5 rounded-lg text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            {busy ? "Verificando..." : "Ingresar"}
          </button>
        </form>
      </div>
    </div>
  );
}
