"use client";

import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Trophy } from "lucide-react";

export function StarblazeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"idle" | "playing" | "gameover">("idle");
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);

  useEffect(() => {
    const saved = Number(localStorage.getItem("jp_starblaze_best") || "0");
    if (Number.isFinite(saved) && saved > 0) setBestScore(saved);
  }, []);

  useEffect(() => {
    if (status !== "playing") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    let animId = 0;
    let currentScore = 0;
    let frame = 0;

    const player = { x: W / 2, y: H - 56, w: 34, h: 28, speed: 6, lives: 3 };
    const keys = new Set<string>();
    const bullets: Array<{ x: number; y: number; vy: number }> = [];
    const enemies: Array<{ x: number; y: number; r: number; vy: number; hp: number; gold: boolean }> = [];
    const stars = Array.from({ length: 65 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      s: Math.random() * 1.8 + 0.5,
      v: Math.random() * 1.5 + 0.5,
    }));

    const onKeyDown = (e: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "Space", " "].includes(e.key)) {
        e.preventDefault();
      }
      keys.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = W / rect.width;
      player.x = Math.max(24, Math.min(W - 24, (e.clientX - rect.left) * scaleX));
    };

    const shoot = () => {
      bullets.push({ x: player.x, y: player.y - 16, vy: -9 });
    };

    const onPointerDown = () => shoot();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onPointerDown);

    const endGame = () => {
      cancelAnimationFrame(animId);
      setScore(currentScore);
      setBestScore((prev) => {
        const next = Math.max(prev, currentScore);
        localStorage.setItem("jp_starblaze_best", String(next));
        return next;
      });
      setStatus("gameover");
    };

    const loop = () => {
      frame++;
      ctx.fillStyle = "#08090d";
      ctx.fillRect(0, 0, W, H);

      // Stars
      for (const st of stars) {
        st.y += st.v;
        if (st.y > H) {
          st.y = 0;
          st.x = Math.random() * W;
        }
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fillRect(st.x, st.y, st.s, st.s);
      }

      // Move player
      if (keys.has("arrowleft") || keys.has("a")) player.x -= player.speed;
      if (keys.has("arrowright") || keys.has("d")) player.x += player.speed;
      player.x = Math.max(24, Math.min(W - 24, player.x));

      if ((keys.has(" ") || keys.has("space")) && frame % 9 === 0) {
        shoot();
      }

      // Spawn enemies
      const spawnRate = Math.max(18, 42 - Math.floor(currentScore / 150));
      if (frame % spawnRate === 0) {
        const gold = Math.random() < 0.18;
        enemies.push({
          x: 28 + Math.random() * (W - 56),
          y: -20,
          r: gold ? 14 : 16,
          vy: (gold ? 3.1 : 2.1) + Math.min(2.8, currentScore / 600),
          hp: gold ? 2 : 1,
          gold,
        });
      }

      // Draw player ship
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.fillStyle = "#E63946";
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(17, 14);
      ctx.lineTo(0, 8);
      ctx.lineTo(-17, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#F59E0B";
      ctx.beginPath();
      ctx.moveTo(-5, 11);
      ctx.lineTo(0, 22 + (frame % 6));
      ctx.lineTo(5, 11);
      ctx.fill();
      ctx.restore();

      // Update bullets
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.y += b.vy;
        ctx.fillStyle = "#FBBF24";
        ctx.fillRect(b.x - 2.5, b.y - 8, 5, 14);
        if (b.y < -16) bullets.splice(i, 1);
      }

      // Update enemies
      for (let i = enemies.length - 1; i >= 0; i--) {
        const en = enemies[i];
        en.y += en.vy;
        ctx.beginPath();
        ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2);
        ctx.fillStyle = en.gold ? "#F59E0B" : "#38BDF8";
        ctx.fill();
        ctx.strokeStyle = "#ffffff44";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Check bullet collision
        let destroyed = false;
        for (let j = bullets.length - 1; j >= 0; j--) {
          const b = bullets[j];
          const dx = b.x - en.x;
          const dy = b.y - en.y;
          if (dx * dx + dy * dy <= (en.r + 6) * (en.r + 6)) {
            bullets.splice(j, 1);
            en.hp--;
            if (en.hp <= 0) {
              currentScore += en.gold ? 50 : 20;
              setScore(currentScore);
              destroyed = true;
            }
            break;
          }
        }
        if (destroyed) {
          enemies.splice(i, 1);
          continue;
        }

        // Player hit
        const pdx = player.x - en.x;
        const pdy = player.y - en.y;
        if (pdx * pdx + pdy * pdy <= (en.r + 14) * (en.r + 14) || en.y > H + 10) {
          enemies.splice(i, 1);
          player.lives--;
          if (player.lives <= 0) {
            endGame();
            return;
          }
        }
      }

      // HUD
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 15px monospace";
      ctx.fillText(`PUNTOS: ${currentScore}`, 16, 28);
      ctx.fillStyle = "#E63946";
      ctx.fillText(`VIDAS: ${"♥ ".repeat(player.lives)}`, W - 135, 28);

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
    };
  }, [status]);

  return (
    <div className="jp-card overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--jp-border)] flex flex-wrap items-center justify-between gap-2 bg-black/40">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-display font-bold text-sm text-white">
            Jugar en el Navegador — Starblaze 2088 (HTML5)
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono-code text-[var(--jp-muted)]">
          <span>Puntos: <strong className="text-white">{score}</strong></span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <Trophy className="w-3.5 h-3.5" /> Récord: {bestScore}
          </span>
        </div>
      </div>

      <div className="relative bg-[#08090d] flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={800}
          height={420}
          className="w-full max-h-[420px] object-contain touch-none cursor-crosshair"
        />

        {status !== "playing" ? (
          <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center space-y-4">
            <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
              {status === "gameover" ? "¡Partida Terminada!" : "STARBLAZE 2088"}
            </h3>
            {status === "gameover" ? (
              <p className="text-amber-300 font-mono-code text-lg font-bold">
                Puntuación final: {score} pts
              </p>
            ) : (
              <p className="text-sm text-gray-300 max-w-md">
                Mueve tu nave con las teclas <strong>Flechas / A-D</strong> o el ratón. Dispara con <strong>Espacio</strong> o clic izquierdo.
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setScore(0);
                setStatus("playing");
              }}
              className="jp-btn-primary inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm cursor-pointer shadow-lg"
            >
              {status === "gameover" ? (
                <>
                  <RotateCcw className="w-4 h-4" /> Jugar de nuevo
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" /> Iniciar Juego Ahora
                </>
              )}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
