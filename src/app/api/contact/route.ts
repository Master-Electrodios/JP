import { z } from "zod";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { getSiteSettings } from "@/lib/settings";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Ingresa tu nombre").max(120),
  contact: z
    .string()
    .trim()
    .min(4, "Ingresa tu correo electrónico o WhatsApp")
    .max(160),
  message: z
    .string()
    .trim()
    .min(5, "Cuéntanos qué necesitas (mínimo 5 caracteres)")
    .max(2500),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    await db.insert(contactMessages).values({
      name: parsed.data.name,
      contact: parsed.data.contact,
      message: parsed.data.message,
      status: "unread",
    });

    const settings = await getSiteSettings();
    return Response.json(
      {
        ok: true,
        message:
          settings.contactSuccessMessage ||
          "Gracias por tu comentario, en breve te daremos una respuesta.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Error guardando mensaje de contacto:", err);
    return Response.json(
      { error: "No se pudo enviar tu mensaje." },
      { status: 500 }
    );
  }
}
