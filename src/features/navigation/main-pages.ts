import type { NavSection } from "./full-tabs";

/** The seven *primary* full-page destinations from the approved header design. */
export const MAIN_PAGES: ReadonlyArray<{ id: NavSection; label: string; urdu: string }> = [
  { id: "daily-deen", label: "Daily reflection", urdu: "روزانہ غور و فکر" },
  { id: "journey", label: "Your journey", urdu: "آپ کا سفر" },
  { id: "chat", label: "Ask Zakaria AI", urdu: "زکریا اے آئی سے پوچھیں" },
  { id: "explore", label: "Explore", urdu: "دریافت کریں" },
  { id: "how-it-works", label: "How it works", urdu: "یہ کیسے کام کرتا ہے" },
  { id: "updates", label: "Community", urdu: "کمیونٹی" },
  { id: "start-here", label: "Start here ↗", urdu: "یہاں سے شروع کریں ↗" },
];
export function isMainPage(page: NavSection): boolean { return MAIN_PAGES.some(item => item.id === page); }
