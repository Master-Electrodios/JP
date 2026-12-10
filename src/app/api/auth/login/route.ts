import { z } from "zod";
import { eq, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, toSafeUser, verifyPassword } from "@/lib/auth";

const loginSchema = z.object({
  identifier: z.string().trim().min(2, "Ingresa tu correo o usuario"),
  password: z.string().min(1, "Ingresa tu contraseña"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const idNorm = parsed.data.identifier.trim();
    const emailNorm = idNorm.toLowerCase();

    const found = await db
      .select()
      .from(users)
      .where(or(eq(users.email, emailNorm), eq(users.username, idNorm)))
      .limit(1);

    if (found.length === 0) {
      return Response.json(
        { error: "Credenciales incorrectas." },
        { status: 401 }
      );
    }

    const userRow = found[0];
    const valid = await verifyPassword(parsed.data.password, userRow.passwordHash);
    if (!valid) {
      return Response.json(
        { error: "Credenciales incorrectas." },
        { status: 401 }
      );
    }

    await createSession(userRow.id, request);
    return Response.json({ user: toSafeUser(userRow) });
  } catch (err) {
    console.error("Error en login:", err);
    return Response.json(
      { error: "Error al iniciar sesión." },
      { status: 500 }
    );
  }
}
