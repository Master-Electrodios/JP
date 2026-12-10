import type { ReactNode } from "react";

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="text-white font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="font-mono-code text-xs px-1.5 py-0.5 rounded bg-white/10 text-amber-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export function MarkdownLite({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let orderedItems: string[] = [];

  const flushLists = (keyPrefix: string) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul
          key={`${keyPrefix}-ul`}
          className="list-disc pl-6 space-y-2 text-gray-300 leading-relaxed"
        >
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
    if (orderedItems.length > 0) {
      blocks.push(
        <ol
          key={`${keyPrefix}-ol`}
          className="list-decimal pl-6 space-y-2 text-gray-300 leading-relaxed"
        >
          {orderedItems.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      orderedItems = [];
    }
  };

  lines.forEach((raw, idx) => {
    const line = raw.trim();
    if (!line) {
      flushLists(`l-${idx}`);
      return;
    }
    if (line.startsWith("## ")) {
      flushLists(`h2-${idx}`);
      blocks.push(
        <h2
          key={`h2-${idx}`}
          className="font-display font-bold text-2xl text-white pt-4 border-b border-[var(--jp-border)] pb-2"
        >
          {line.slice(3)}
        </h2>
      );
      return;
    }
    if (line.startsWith("### ")) {
      flushLists(`h3-${idx}`);
      blocks.push(
        <h3
          key={`h3-${idx}`}
          className="font-display font-bold text-lg text-white pt-3"
        >
          {line.slice(4)}
        </h3>
      );
      return;
    }
    if (line.startsWith("- ") || line.startsWith("* ")) {
      if (orderedItems.length > 0) flushLists(`sw-${idx}`);
      listItems.push(line.slice(2));
      return;
    }
    const numMatch = line.match(/^\d+\.\s+(.*)$/);
    if (numMatch) {
      if (listItems.length > 0) flushLists(`sw-${idx}`);
      orderedItems.push(numMatch[1]);
      return;
    }

    flushLists(`p-${idx}`);
    blocks.push(
      <p key={`p-${idx}`} className="text-gray-300 leading-relaxed">
        {renderInline(line)}
      </p>
    );
  });

  flushLists("end");

  return <div className="space-y-4 text-sm sm:text-base">{blocks}</div>;
}
