import { ALL_TABS, groupForTab, type NavSection } from './full-tabs.ts';
/** Contextual navigation does not share chat data or open third-party pages. */
const SUGGESTIONS: Partial<Record<NavSection, readonly NavSection[]>> = {
  home: ['start-here','chat','journey'], 'start-here': ['journey','quran-references','jamaat'],
  chat: ['notebook','source-review','scholar'], 'daily-deen': ['quran-references','duas','journey'],
  'quran-references': ['source-review','surah','hadith-guide'], 'hadith-guide': ['source-review','scholar','daily-deen'],
  duas: ['daily-deen','quran-references','journey'], surah: ['quran-references','explore','journey'],
  explore: ['activities','learning-goals','chat'], 'learning-goals': ['journey','activities','notebook'],
  activities: ['journey','explore','notebook'], 'source-review': ['quran-references','hadith-guide','scholar'],
  'deen-tools': ['salah','duas','journey'], salah: ['jamaat','deen-tools','journey'],
  jamaat: ['visitor','updates','help'], updates: ['visitor','jamaat','help'], visitor: ['jamaat','scholar','help'],
  scholar: ['source-review','hadith-guide','help'], journey: ['explore','notebook','learning-goals'],
  notebook: ['journey','source-review','chat'], account: ['help','notebook','chat'],
  help: ['how-it-works','source-review','start-here'], 'how-it-works': ['help','source-review','chat'], about: ['help','start-here','chat'],
};
export function relatedPages(id: NavSection): readonly NavSection[] {
  const candidates = SUGGESTIONS[id] ?? groupForTab(id).tabs.map(t=>t.id).filter(x=>x!==id);
  return [...new Set(candidates)].filter(next => next !== id && ALL_TABS.some(tab => tab.id === next)).slice(0,3);
}
