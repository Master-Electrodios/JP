import { readFile } from "node:fs/promises";
import path from "node:path";
import { uploadsDirectory, imageTypes } from "@/lib/uploads";

export const dynamic = "force-dynamic";
export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  const match = /^img-\d{10,16}-[a-f0-9]{12}\.(jpg|png|webp|gif)$/.exec(filename);
  if (!match) return new Response(null, { status: 404 });
  try {
    const data = await readFile(path.join(uploadsDirectory(), filename));
    return new Response(new Uint8Array(data), { headers: {
      "Content-Type": imageTypes[match[1]],
      "Content-Length": String(data.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
