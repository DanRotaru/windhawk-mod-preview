import hljs from 'highlight.js/lib/core';
import cpp from 'highlight.js/lib/languages/cpp';

hljs.registerLanguage('cpp', cpp);

/** Larger sources are shown without colors (highlighting them would be slow). */
const HIGHLIGHT_LIMIT = 400_000;

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
export const escapeHtml = (s: string): string => s.replace(/[&<>]/g, (c) => ESCAPES[c]);

/** C++ source as highlight.js HTML. */
export function highlightCpp(source: string): string {
  if (source.length > HIGHLIGHT_LIMIT) return escapeHtml(source);
  try {
    return hljs.highlight(source, { language: 'cpp', ignoreIllegals: true }).value;
  } catch {
    return escapeHtml(source);
  }
}
