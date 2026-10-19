# Zakaria AI

A mobile-first web app for the Zakaria Masjid community in Dewsbury, West Yorkshire.

## What this is

Zakaria AI is a **digital companion concept** — a prototype that provides a calm, welcoming interface for community members to ask questions and explore five community pathways.

**Current stage:** Frontend prototype with demo chat responses. No live AI, database, or external service is connected.

## Features

- **Homepage** with the tagline "A place to begin" and subtitle "Your companion for the Zakaria community"
- **Chat input** with send button, example prompts, message bubbles, loading indicators, and error states
- **Five interactive pathway cards:** Masjid, Islamic Learning, Tabligh & Da'wah, Rida Boys & Rida Girls, Community
- **Navigation:** Home, Explore, and About sections
- **About section** with safety commitments
- **Green-and-cream design** with rounded cards, subtle shadows, and generous spacing

## How the chat works

The chat uses a **demo response system** — all responses are clearly labelled as prototype content. The chat logic is kept separate from the UI in `src/features/chat/` so a real AI backend can be connected later by replacing the demo response generator.

## Safety commitments

- Zakaria AI is not an Imam, Mufti, scholar, or human
- It is not officially endorsed by Zakaria Masjid
- It never invents local prayer times, Jumu'ah times, announcements, programmes, contacts, or services
- It never fabricates Qur'an verses, hadith, quotations, or religious rulings
- It distinguishes verified official Zakaria information from general Islamic information
- If verified local information is unavailable, it says so plainly
- For religious rulings or scholarly judgement, it refers to a qualified scholar

## Project structure

```
src/
├── App.tsx                      # Main app — layout and navigation
├── main.tsx                     # Entry point
├── styles/global.css            # Green-and-cream design system
├── components/
│   ├── Header.tsx               # Sticky header with nav
│   ├── Hero.tsx                 # Hero section with heading
│   ├── ChatSection.tsx          # Chat input, messages, examples
│   ├── Pathways.tsx             # Five pathway cards + detail panel
│   ├── About.tsx                # About section with safety commitments
│   ├── Footer.tsx               # Footer with disclaimer
│   └── icons.tsx                # SVG icon components
├── features/chat/
│   ├── types.ts                 # Chat message types
│   ├── demo-responses.ts        # Demo response generator (replaceable)
│   └── use-zakaria-chat.ts      # Chat state management hook
├── data/
│   └── pathways.ts              # Pathway card data and example prompts
└── zakaria-ai/
    ├── instructions.ts           # System instructions (identity + safety rules)
    └── knowledge/
        ├── types.ts              # Knowledge document types
        ├── retrieval.ts          # Retrieval layer (searches empty modules)
        ├── zakaria/index.ts      # Zakaria module (empty)
        ├── islamic/index.ts      # Islamic module (empty)
        └── tabligh/index.ts      # Tabligh module (empty)
```

## What remains to be connected

1. **AI provider** — Replace the demo response generator with a real AI backend (e.g., a Supabase edge function calling an AI API). The system instructions in `src/zakaria-ai/instructions.ts` are ready to use.
2. **Knowledge base** — Populate the three knowledge modules (`zakaria`, `islamic`, `tabligh`) with verified, approved content. The retrieval layer is in place but all modules are currently empty.
3. **Supabase** — Connect a database for storing chat history, knowledge documents, or other persistent data.

## Development

```bash
npm install      # Install dependencies
npm run dev      # Start dev server
npm run build    # Type-check and build for production
```

## Tech stack

- React 18 + TypeScript
- Vite 6
- No external dependencies beyond React
