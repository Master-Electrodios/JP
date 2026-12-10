import { z } from "zod";
import { eq, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, hashPassword, toSafeUser } from "@/lib/auth";

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "El usuario debe tener al menos 3 caracteres")
    .max(40, "El usuario no puede superar 40 caracteres")
    .regex(/^[a-zA-Z0-9_.-]+$/, "Solo letras, números, puntos y guiones"),
  email: z.string().trim().email("Correo electrónico inválido").max(160),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres")
    .max(120),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const username = parsed.data.username;

    const existing = await db
      .select({ id: users.id, email: users.email, username: users.username })
      .from(users)
      .where(or(eq(users.email, email), eq(users.username, username)))
      .limit(1);

    if (existing.length > 0) {
      return Response.json(
        {
          error:
            existing[0].email === email
              ? "Ya existe una cuenta con ese correo electrónico."
              : "Ese nombre de usuario ya está en uso.",
        },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const [created] = await db
      .insert(users)
      .values({
        username,
        email,
        passwordHash,
        role: "visitor",
        downloadCredits: 0,
      })
      .returning();

    await createSession(created.id, request);
    return Response.json({ user: toSafeUser(created) }, { status: 201 });
  } catch (err) {
    console.error("Error en register:", err);
    return Response.json(
      { error: "No se pudo completar el registro." },
      { status: 500 }
    );
  }
}
