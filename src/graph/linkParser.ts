/**
 * Simple markdown link / wikilink / tag parser
 * - finds wikilinks like [[Some Note]]
 * - finds markdown links [text](path or url)
 * - finds tags like #tag
 *
 * Returns object with arrays: wikilinks (targets), mdLinks (hrefs), tags
 */

const WIKILINK_RE = /\[\[([^\]\|#]+)(?:\|[^\]]+)?\]\]/g;
const MD_LINK_RE = /\[([^\]]+)\]\(([^)]+)\)/g;
const TAG_RE = /(^|\s)#([a-zA-Z0-9\-_]+)/g;

export interface ParsedLinks {
  wikilinks: string[]; // raw target strings
  mdLinks: { text: string; href: string }[];
  tags: string[]; // 'tag' without '#'
}

export function parseLinksFromMarkdown(md: string): ParsedLinks {
  const wikilinks = new Set<string>();
  const mdLinks: { text: string; href: string }[] = new Array();
  const tags = new Set<string>();

  let m: RegExpExecArray | null;
  // wikilinks
  while ((m = WIKILINK_RE.exec(md)) !== null) {
    const target = m[1].trim();
    if (target) wikilinks.add(target);
  }
  // md links
  while ((m = MD_LINK_RE.exec(md)) !== null) {
    const text = m[1];
    const href = m[2];
    mdLinks.push({ text, href });
  }
  // tags
  while ((m = TAG_RE.exec(md)) !== null) {
    const tag = m[2];
    if (tag) tags.add(tag);
  }

  return {
    wikilinks: Array.from(wikilinks),
    mdLinks,
    tags: Array.from(tags),
  };
}