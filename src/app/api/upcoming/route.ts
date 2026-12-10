import { getGroupedUpcomingItems } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || undefined;
    const groups = await getGroupedUpcomingItems(q);
    return Response.json({ groups });
  } catch (err) {
    console.error("Error cargando lista de juegos:", err);
    return Response.json(
      { error: "No se pudo cargar la lista." },
      { status: 500 }
    );
  }
}
