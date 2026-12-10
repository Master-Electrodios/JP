import { readFile } from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/auth";

// Literal file paths keep Next's standalone trace narrow. Neither the request
// path nor a user's filename is ever passed to a filesystem operation.
const files = new Map([
  ["guia", { name: "DEPLOYMENT.md", type: "text/markdown; charset=utf-8", read: () => readFile(path.join(process.cwd(), "DEPLOYMENT.md")) }],
  ["compose", { name: "docker-compose.yml", type: "application/yaml", read: () => readFile(path.join(process.cwd(), "docker-compose.yml")) }],
  ["proyecto", { name: "juegospirata-coolify.zip", type: "application/zip", read: () => readFile(path.join(process.cwd(), "artifacts/juegospirata-coolify.zip")) }],
]);
export async function GET(_request: Request, { params }: { params: Promise<{asset: string}> }) {
  const auth = await requireAdmin(); if (!auth.ok) return auth.response;
  const { asset } = await params;
  const file = files.get(asset);
  if (!file || (asset === "proyecto" && process.env.APP_ENV === "production")) return new Response(null, { status:404 });
  try {
    const data = await file.read();
    return new Response(new Uint8Array(data), { headers: { "Content-Type":file.type, "Content-Disposition":`attachment; filename="${file.name}"`, "Cache-Control":"private, no-store", "X-Content-Type-Options":"nosniff" } });
  } catch { return Response.json({ error:"El archivo no está incluido en esta instalación." }, {status:404}); }
}
