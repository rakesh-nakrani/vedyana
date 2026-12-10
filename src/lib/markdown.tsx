import { Marked } from "marked";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Raw HTML typed into the admin editor is shown as text, never executed.
const md = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    html(token) {
      return escapeHtml(token.text);
    },
    link(token) {
      const href = token.href || "";
      const safe = /^(https?:|mailto:|tel:|\/|#)/i.test(href) ? href : "#";
      const external = /^https?:/i.test(safe) && !safe.includes("vedyana.com");
      const text = this.parser.parseInline(token.tokens);
      return `<a href="${escapeHtml(safe)}"${external ? ' target="_blank" rel="noopener"' : ""}>${text}</a>`;
    },
  },
});

export function renderMarkdown(src: string) {
  return md.parse(src || "", { async: false }) as string;
}

export function Markdown({ source, className = "prose-v" }: { source: string; className?: string }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: renderMarkdown(source) }} />;
}
