import { getGroupedCheats } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || undefined;
    const groups = await getGroupedCheats(q);
    return Response.json({ groups });
  } catch (err) {
    console.error("Error cargando trucos:", err);
    return Response.json(
      { error: "No se pudieron cargar los trucos." },
      { status: 500 }
    );
  }
}
