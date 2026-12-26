import type { ReactNode } from "react";
import { parseMarkdown, parseMarkdownInline } from "@/lib/markdown";
import { cn } from "@/utils/cn";

function Inline({ text }: { text: string }) {
  return <>{parseMarkdownInline(text).map((token, index) => {
    if (token.type === "bold") return <strong key={index} className="font-bold">{token.text}</strong>;
    if (token.type === "link" && token.url) {
      const external = /^https?:\/\//.test(token.url);
      return <a key={index} href={token.url} target={external ? "_blank" : undefined} rel={external ? "noreferrer noopener" : undefined} className="text-primary underline">{token.text}</a>;
    }
    return <span key={index}>{token.text}</span>;
  })}</>;
}

/** Safe Markdown view: React text nodes only, with no dangerouslySetInnerHTML. */
export function Markdown({ source, className }: { source: string; className?: string }) {
  const blocks = parseMarkdown(source);
  return <div className={cn("flex flex-col gap-3 text-body leading-7 text-text", className)}>
    {blocks.map((block, index): ReactNode => {
      if (block.type === "heading") {
        const Tag = `h${block.level}` as "h1" | "h2" | "h3";
        return <Tag key={index} className={block.level === 1 ? "text-title font-extrabold" : block.level === 2 ? "text-section font-extrabold" : "text-body font-bold"}>{<Inline text={block.text} />}</Tag>;
      }
      if (block.type === "paragraph") return <p key={index} className="whitespace-pre-line text-text-muted"><Inline text={block.text} /></p>;
      if (block.type === "divider") return <hr key={index} className="border-border" />;
      const Tag = block.ordered ? "ol" : "ul";
      return <Tag key={index} className={cn("flex flex-col gap-2 ps-5", block.ordered ? "list-decimal" : "list-disc")}>{block.items.map((item, itemIndex) => <li key={itemIndex}><Inline text={item} /></li>)}</Tag>;
    })}
  </div>;
}
