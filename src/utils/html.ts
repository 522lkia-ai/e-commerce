const ALLOWED_TAGS = new Set(["B", "STRONG", "I", "EM", "U", "UL", "OL", "LI", "BR", "P", "DIV"]);

/** Keeps only basic formatting tags from the rich-text editor; strips attributes, scripts and everything else. */
export function sanitizeHtml(html: string): string {
  const doc = new DOMParser().parseFromString("<body>" + html + "</body>", "text/html");
  (function walk(node: Node) {
    Array.from(node.childNodes).forEach((ch) => {
      if (ch.nodeType === 3) return;
      const el = ch as Element;
      if (ch.nodeType !== 1 || ["SCRIPT", "STYLE", "IFRAME", "OBJECT"].includes(el.tagName)) {
        el.remove();
        return;
      }
      walk(el);
      if (ALLOWED_TAGS.has(el.tagName)) Array.from(el.attributes).forEach((a) => el.removeAttribute(a.name));
      else el.replaceWith(...Array.from(el.childNodes));
    });
  })(doc.body);
  return doc.body.innerHTML;
}

export const htmlToText = (html: string): string => (new DOMParser().parseFromString(html || "", "text/html").body.textContent || "").trim();
