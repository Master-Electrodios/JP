import { getPublicPosts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const section = searchParams.get("section") || undefined;
    const query = searchParams.get("q") || undefined;
    const category = searchParams.get("category") || undefined;
    const featuredOnly = searchParams.get("featured") === "1";
    const limitRaw = Number(searchParams.get("limit") || "48");
    const offsetRaw = Number(searchParams.get("offset") || "0");

    const items = await getPublicPosts({
      section,
      query,
      category,
      featuredOnly,
      limit: Number.isFinite(limitRaw) ? limitRaw : 48,
      offset: Number.isFinite(offsetRaw) ? offsetRaw : 0,
    });

    return Response.json({ posts: items });
  } catch (err) {
    console.error("Error listando posts:", err);
    return Response.json(
      { error: "No se pudieron cargar las publicaciones." },
      { status: 500 }
    );
  }
}
