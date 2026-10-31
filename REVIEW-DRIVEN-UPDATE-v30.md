# Review-driven update v30

Source: DeepSeek review of v29 supplied by the project owner.

This version addresses the ten priority items in the review in the **standalone HTML website preview**. The React/Vite app and Supabase backend have not been changed by these patches. Do not infer production readiness from a static-preview fix.

Review and testing should verify at minimum: (1) clear chat during the 550ms delay, (2) English/Urdu toggle and reload, (3) clear chat while Urdu is active, (4) screen-reader announcements for user and demo messages, (5) disabled send while pending, (6) all pathway buttons' initial and changed `aria-pressed`, (7) report dialog draft reset and backdrop click, (8) initial search count, (9) visible Urdu partial-translation banner, and (10) mobile/desktop keyboard operation.

The prototype is for the Zakaria Masjid community in Dewsbury, West Yorkshire, but it remains independent and unendorsed unless permission is formally obtained. No live AI, mosque timetable, verified mosque knowledge base, report destination, or human escalation is connected.
