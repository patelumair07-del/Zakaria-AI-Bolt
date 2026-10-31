/**
 * Conservative display-only etiquette helper for assistant prose.
 * Never run this over retrieved source panels, user text, code, or quoted text.
 * Existing honorifics are preserved and repeated application is idempotent.
 */
const PROTECTED_SPANS = /(```[\s\S]*?```|`[^`\n]*`|https?:\/\/[^\s)]+|^[\t ]*>[^\n]*$|“[^”]*”|"[^"\n]*")/gm;

function formatPlainProse(text: string): string {
  return text
    .replace(/\bProphet\s+Muhammad\b(?!\s*(?:\((?:peace be upon him|PBUH|SAW|ﷺ)\)|ﷺ))/gi, (name) => `${name} (peace be upon him)`)
    .replace(/\bAllah\b(?!\s*(?:\((?:SWT|ﷻ)\)|ﷻ))/gi, (name) => `${name} (SWT)`);
}

export function formatAssistantHonorifics(content: string): string {
  if (!content) return content;
  return content.split(PROTECTED_SPANS).map((segment) => {
    if (!segment) return segment;
    if (segment.startsWith("```") || segment.startsWith("`") || /^https?:\/\//i.test(segment) || /^[\t ]*>/.test(segment) || segment.startsWith("“") || segment.startsWith('"')) {
      return segment;
    }
    return formatPlainProse(segment);
  }).join("");
}
