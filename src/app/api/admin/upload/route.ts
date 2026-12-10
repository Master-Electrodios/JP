import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/auth";
import { uploadsDirectory, detectImage, imageTypes } from "@/lib/uploads";

const MAX_BYTES = 5 * 1024 * 1024;
export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  if (Number(request.headers.get("content-length")) > MAX_BYTES + 65_536) {
    return Response.json({ error: "Máximo: 5 MB por imagen." }, { status: 413 });
  }
  try {
    const file = (await request.formData()).get("file");
    if (!(file instanceof File) || !file.size || file.size > MAX_BYTES) {
      return Response.json({ error: "Selecciona una imagen de hasta 5 MB." }, { status: 400 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const ext = detectImage(bytes);
    if (!ext || file.type !== imageTypes[ext]) {
      return Response.json({ error: "Usa un archivo JPG, PNG, WebP o GIF válido." }, { status: 415 });
    }
    const dir = uploadsDirectory();
    await mkdir(dir, { recursive: true });
    const name = `img-${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`;
    await writeFile(path.join(dir, name), bytes, { flag: "wx", mode: 0o640 });
    return Response.json({ ok: true, url: `/uploads/${name}` }, { status: 201 });
  } catch {
    return Response.json({ error: "No se pudo guardar la imagen. Comprueba el volumen de subidas." }, { status: 500 });
  }
}
