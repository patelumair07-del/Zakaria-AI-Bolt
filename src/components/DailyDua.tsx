import { useEffect, useMemo, useState } from "react";
import {
  DAILY_DUAS,
  DUA_CATEGORY_LABELS,
  filterDuas,
  getAdjacentDua,
  getDailyDua,
  getDuaStreak,
  isDuaCompletedToday,
  markDuaCompleted,
  parseDuaPreferences,
  toggleFavorite,
  type DailyDuaEntry,
  type DuaCategory,
  type DuaPreferences,
} from "../features/daily-deen/daily-dua";

const STORAGE_KEY = "zakaria-ai.daily-dua.preferences.v1";

function loadPreferences(): DuaPreferences {
  if (typeof window === "undefined") return parseDuaPreferences(null);
  try {
    return parseDuaPreferences(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return parseDuaPreferences(null);
  }
}

function formatCopyText(dua: DailyDuaEntry): string {
  return `${dua.title}\n\n${dua.arabic}\n\n${dua.transliteration}\n\nMeaning: ${dua.meaning}\nSource: ${dua.reference}\n${dua.source}`;
}

export function DailyDua() {
  const [today, setToday] = useState(() => new Date());
  const [selectedDua, setSelectedDua] = useState(() => getDailyDua());
  const [preferences, setPreferences] = useState(loadPreferences);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<DuaCategory | "all">("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [copyMessage, setCopyMessage] = useState("");

  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
    const timer = window.setTimeout(() => {
      const next = new Date();
      setToday(next);
      setSelectedDua(getDailyDua(next));
    }, Math.max(1_000, nextMidnight - now.getTime() + 300));
    return () => window.clearTimeout(timer);
  }, [today]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // The feature still works for the current session if storage is blocked.
    }
  }, [preferences]);

  useEffect(() => {
    const syncPreferences = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      setPreferences(parseDuaPreferences(event.key === null ? null : event.newValue));
    };
    window.addEventListener("storage", syncPreferences);
    return () => window.removeEventListener("storage", syncPreferences);
  }, []);

  const filteredDuas = useMemo(() => {
    const base = favoritesOnly ? DAILY_DUAS.filter((dua) => preferences.favoriteIds.includes(dua.id)) : DAILY_DUAS;
    return filterDuas(base, query, category, preferences.favoriteIds);
  }, [category, favoritesOnly, preferences.favoriteIds, query]);

  const isFavorite = preferences.favoriteIds.includes(selectedDua.id);
  const completedToday = isDuaCompletedToday(preferences.completedDayKeys, today);
  const streak = getDuaStreak(preferences.completedDayKeys, today);

  const updatePreferences = (patch: Partial<DuaPreferences>) => {
    setPreferences((current) => ({ ...current, ...patch }));
  };

  const selectDua = (dua: DailyDuaEntry) => {
    setSelectedDua(dua);
    setCopyMessage("");
  };

  const handleFavorite = () => {
    updatePreferences({ favoriteIds: toggleFavorite(preferences.favoriteIds, selectedDua.id) });
  };

  const handleCompleted = () => {
    if (completedToday) return;
    updatePreferences({ completedDayKeys: markDuaCompleted(preferences.completedDayKeys, today) });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatCopyText(selectedDua));
      setCopyMessage("Dua copied to clipboard.");
    } catch {
      setCopyMessage("Clipboard unavailable. You can still select and copy the text manually.");
    }
  };

  return (
    <section className="daily-dua-section" id="daily-dua" aria-labelledby="daily-dua-heading">
      <div className="daily-dua-inner">
        <div className="daily-dua-heading">
          <p className="daily-dua-eyebrow">A source-linked Qur'anic supplication each day</p>
          <h2 id="daily-dua-heading">Dua of the Day</h2>
          <p>Explore {DAILY_DUAS.length} Qur'anic duas with Arabic, transliteration, concise meaning, source links, favourites and a gentle daily habit.</p>
        </div>

        <div className="daily-dua-layout">
          <article className="daily-dua-featured" aria-live="polite">
            <div className="daily-dua-meta-row">
              <span className="daily-dua-category">{DUA_CATEGORY_LABELS[selectedDua.category]}</span>
              <span>{selectedDua.reference}</span>
            </div>
            <h3>{selectedDua.title}</h3>
            <p className="daily-dua-arabic" lang="ar" dir="rtl">{selectedDua.arabic}</p>
            {preferences.showTransliteration && <p className="daily-dua-transliteration">{selectedDua.transliteration}</p>}
            <div className="daily-dua-meaning">
              <h4>Meaning</h4>
              <p>{selectedDua.meaning}</p>
            </div>
            <div className="daily-dua-context">
              <h4>Reflection</h4>
              <p>{selectedDua.context}</p>
            </div>
            <a className="daily-dua-source" href={selectedDua.source} target="_blank" rel="noreferrer">Check the verse and context on Quran.com <span aria-hidden="true">↗</span></a>

            <div className="daily-dua-actions" aria-label="Dua actions">
              <button type="button" onClick={handleCompleted} disabled={completedToday} aria-pressed={completedToday}>{completedToday ? "✓ Read today" : "Mark as read today"}</button>
              <button type="button" onClick={handleFavorite} aria-pressed={isFavorite}>{isFavorite ? "★ Saved" : "☆ Save dua"}</button>
              <button type="button" onClick={() => updatePreferences({ showTransliteration: !preferences.showTransliteration })} aria-pressed={preferences.showTransliteration}>{preferences.showTransliteration ? "Hide transliteration" : "Show transliteration"}</button>
              <button type="button" onClick={handleCopy}>Copy</button>
            </div>
            <p className="daily-dua-copy-status" role="status" aria-live="polite">{copyMessage}</p>

            <div className="daily-dua-navigation">
              <button type="button" onClick={() => selectDua(getAdjacentDua(selectedDua.id, -1))}>← Previous dua</button>
              <button type="button" onClick={() => selectDua(getDailyDua(today))}>Today's dua</button>
              <button type="button" onClick={() => selectDua(getAdjacentDua(selectedDua.id, 1))}>Next dua →</button>
            </div>
          </article>

          <aside className="daily-dua-progress" aria-label="Dua habit progress">
            <h3>Your dua habit</h3>
            <div className="daily-dua-stat"><strong>{streak}</strong><span>day streak</span></div>
            <div className="daily-dua-stat"><strong>{preferences.favoriteIds.length}</strong><span>saved duas</span></div>
            <div className="daily-dua-stat"><strong>{preferences.completedDayKeys.length}</strong><span>days marked read</span></div>
            <p>Progress is stored only in this browser. It is not a religious score and missing a day does not mean you have failed.</p>
          </aside>
        </div>

        <div className="daily-dua-library" aria-labelledby="dua-library-heading">
          <div className="daily-dua-library-heading">
            <div><p className="daily-dua-eyebrow">Explore more</p><h3 id="dua-library-heading">Dua library</h3></div>
            <label className="daily-dua-search"><span>Search duas</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. forgiveness, family, ease" /></label>
          </div>

          <div className="daily-dua-filters" aria-label="Filter duas">
            <button type="button" className={category === "all" ? "is-active" : ""} aria-pressed={category === "all"} onClick={() => setCategory("all")}>All</button>
            {(Object.entries(DUA_CATEGORY_LABELS) as [DuaCategory, string][]).map(([value, label]) => (
              <button key={value} type="button" className={category === value ? "is-active" : ""} aria-pressed={category === value} onClick={() => setCategory(value)}>{label}</button>
            ))}
            <button type="button" className={favoritesOnly ? "is-active" : ""} aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly((value) => !value)}>★ Favourites</button>
          </div>

          {filteredDuas.length > 0 ? (
            <div className="daily-dua-library-grid">
              {filteredDuas.map((dua) => (
                <button key={dua.id} type="button" className={dua.id === selectedDua.id ? "daily-dua-library-card is-selected" : "daily-dua-library-card"} aria-pressed={dua.id === selectedDua.id} onClick={() => selectDua(dua)}>
                  <span>{DUA_CATEGORY_LABELS[dua.category]}</span>
                  <strong>{dua.title}</strong>
                  <small>{dua.reference}{preferences.favoriteIds.includes(dua.id) ? " · ★ Saved" : ""}</small>
                </button>
              ))}
            </div>
          ) : (
            <p className="daily-dua-empty">No duas match these filters. Try another category or search.</p>
          )}
        </div>

        <p className="daily-dua-disclaimer">These are Qur'anic duas with links to the verse context. English meanings are concise interface renderings, not a substitute for a trusted translation, tafsir or qualified scholarly guidance.</p>
      </div>
    </section>
  );
}
