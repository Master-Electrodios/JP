import { getGroupedCheats } from "@/lib/queries";
import { getSiteSettings } from "@/lib/settings";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

function csvEscape(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") === "csv" ? "csv" : "txt";
    const selectedParam = searchParams.getAll("game");
    const gamesPipe = searchParams.get("games");

    const requestedSet = new Set<string>();
    for (const g of selectedParam) {
      if (g.trim()) requestedSet.add(g.trim().toLowerCase());
    }
    if (gamesPipe) {
      for (const g of gamesPipe.split("||")) {
        if (g.trim()) requestedSet.add(g.trim().toLowerCase());
      }
    }

    const allGroups = await getGroupedCheats();
    const groups =
      requestedSet.size > 0
        ? allGroups.filter((g) => requestedSet.has(g.gameName.toLowerCase()))
        : allGroups;

    if (groups.length === 0) {
      return Response.json(
        { error: "No se encontraron trucos para los juegos seleccionados." },
        { status: 404 }
      );
    }

    const settings = await getSiteSettings();
    const fileBase =
      groups.length === 1
        ? `trucos-${slugify(groups[0].gameName)}`
        : `trucos-${groups.length}-juegos-${slugify(settings.siteName)}`;

    if (format === "csv") {
      const lines: string[] = [
        [
          csvEscape("Nombre del juego"),
          csvEscape("Código de truco"),
          csvEscape("Para qué sirve"),
          csvEscape("Descripción"),
        ].join(","),
      ];
      for (const group of groups) {
        for (const item of group.items) {
          lines.push(
            [
              csvEscape(item.gameName),
              csvEscape(item.code),
              csvEscape(item.purpose),
              csvEscape(item.description),
            ].join(",")
          );
        }
      }
      const content = "\uFEFF" + lines.join("\r\n");
      return new Response(content, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${fileBase}.csv"`,
        },
      });
    }

    // Clean formatted TXT export
    const sections: string[] = [
      `==================================================`,
      `  ${settings.siteName.toUpperCase()} — LISTA DE TRUCOS`,
      `  "${settings.slogan}"`,
      `==================================================`,
      ``,
    ];

    for (const group of groups) {
      sections.push(`▸ ${group.gameName.toUpperCase()} (${group.items.length} trucos)`);
      sections.push(`--------------------------------------------------`);
      for (const item of group.items) {
        sections.push(`• Código: ${item.code}`);
        sections.push(`  Para qué sirve: ${item.purpose}`);
        if (item.description) {
          sections.push(`  Descripción: ${item.description}`);
        }
        sections.push(``);
      }
      sections.push(``);
    }

    return new Response(sections.join("\r\n"), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileBase}.txt"`,
      },
    });
  } catch (err) {
    console.error("Error exportando trucos:", err);
    return Response.json(
      { error: "No se pudo exportar la lista de trucos." },
      { status: 500 }
    );
  }
}
