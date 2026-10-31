import { useState } from "react";

const DEFINITIONS: Record<string, { term: string; definition: string }> = {
  halaqah: { term: "Halaqah", definition: "A small gathering or circle for Islamic learning." },
  wudu: { term: "Wudu", definition: "Ritual washing performed before Salah." },
  ghusl: { term: "Ghusl", definition: "Full-body ritual washing required in certain circumstances." },
  salah: { term: "Salah", definition: "The prescribed Islamic ritual prayer." },
  namaz: { term: "Namaz", definition: "A commonly used Urdu/Persian word for Salah." },
  tafsir: { term: "Tafsir", definition: "Explanation and commentary on the meanings of the Qur’an." },
  fiqh: { term: "Fiqh", definition: "The scholarly understanding of practical Islamic rulings." },
  madhhab: { term: "Madhhab", definition: "A recognised school of Islamic legal thought." },
  madhab: { term: "Madhab", definition: "A recognised school of Islamic legal thought; also spelled madhhab." },
  janazah: { term: "Janazah", definition: "The Islamic funeral prayer and related funeral rites." },
  khutbah: { term: "Khutbah", definition: "A religious sermon, including the Friday sermon." },
  deen: { term: "Deen", definition: "Faith and the way of life shaped by Islam." },
  dawah: { term: "Dawah", definition: "Inviting or conveying the message of Islam with wisdom and good character." },
  "da'wah": { term: "Da’wah", definition: "Inviting or conveying the message of Islam with wisdom and good character." },
  rakah: { term: "Rakah", definition: "One unit of Salah (prayer), made up of prescribed standing, recitation and movements." },
  "rak'ah": { term: "Rak'ah", definition: "One unit of Salah (prayer), made up of prescribed standing, recitation and movements." },
  siparah: { term: "Siparah", definition: "One of the 30 sections (juz) into which the Qur’an is divided." },
  sipara: { term: "Sipara", definition: "One of the 30 sections (juz) into which the Qur’an is divided." },
  juz: { term: "Juz", definition: "One of the 30 sections of the Qur’an; also commonly called a siparah or sipara." },
  "mas'alah": { term: "Mas'alah", definition: "A question or issue, often one that needs an explanation or scholarly guidance." },
  masalah: { term: "Masalah", definition: "A question or issue, often one that needs an explanation or scholarly guidance." },
  "jama'at": { term: "Jama'at", definition: "Congregational prayer performed together." },
  jamaat: { term: "Jama'at", definition: "Congregational prayer performed together." },
};

const TERM_PATTERN = /\b(Halaqah|Wudu|Ghusl|Salah|Namaz|Tafsir|Fiqh|Madhhab|Madhab|Janazah|Khutbah|Deen|Dawah|Da\'wah|Rakah|Rak\'ah|Siparah|Sipara|Juz|Mas\'alah|Masalah|Jama\'at|Jamaat)\b/gi;

export function GlossaryText({ text }: { text: string }) {
  const [openTerm, setOpenTerm] = useState<string | null>(null);
  const parts = text.split(TERM_PATTERN);

  return (
    <span className="glossary-text">
      {parts.map((part, index) => {
        const key = part.toLocaleLowerCase("en-GB");
        const entry = DEFINITIONS[key];
        if (!entry) return <span key={`${index}-${part}`}>{part}</span>;
        const isOpen = openTerm === key;
        return (
          <span className="glossary-term-wrap" key={`${index}-${part}`}>
            <button
              type="button"
              className="glossary-term"
              aria-expanded={isOpen}
              aria-label={`Explain ${entry.term}`}
              onClick={() => setOpenTerm(isOpen ? null : key)}
            >
              {part}
            </button>
            {isOpen && <span className="glossary-definition" role="status"><strong>{entry.term}:</strong> {entry.definition}</span>}
          </span>
        );
      })}
    </span>
  );
}
