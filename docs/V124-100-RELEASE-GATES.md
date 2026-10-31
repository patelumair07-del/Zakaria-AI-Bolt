# v124 — 100 Executable Release Checks

**What this means:** 100 separate named executable source/local contract checks passed; **not** 100 newly added application features. Many protect existing functionality. They do not prove a full React build, deployed HTTPS, real Supabase/Groq, real service-worker offline installation, scholarly review or legal compliance.

Run: `npm run smoke:v124-release-100`. GitHub CI also enforces it before releasing the static preview.


## Identity and navigation

1. HTML document declares English language
2. static title identifies offline independent preview
3. exactly seven primary navigation links
4. exactly seven app home-screen shortcuts
5. all seven shortcut names agree with the user-visible navigation
6. all seven shortcut URLs are only local fragment routes
7. there are precisely seven non-home section destinations
8. a single home page is initially active
9. responsive menu reuses all canonical route keys
10. React full tabs are implemented separately from the static download

## Accessibility

11. first keyboard tab can skip to main content
12. main landmark has its destination ID and programmatic focus
13. seven navigable routes have H1 page headings
14. mobile disclosure identifies its controlled menu
15. menu state is communicated through aria-expanded
16. active mobile link receives aria-current state
17. mobile Escape closes and returns focus to its toggle
18. theme button exposes current pressed state
19. reduced-motion user preference is respected
20. route changes focus the destination heading

## Local privacy

21. private reflection has a 4000-character input bound
22. private learning question has a 1500-character input bound
23. reflection autocomplete is disabled
24. question autocomplete is disabled
25. static preview never invokes browser persistent localStorage
26. static preview never invokes browser persistent indexedDB
27. static preview never invokes sessionStorage
28. private note lifecycle resets on pagehide
29. BFCache restore clears private memory
30. private reflection is not silently overwritten by templates

## Question preparation

31. preview plainly states it has no connected chatbot
32. preview labels simulated question output as non-AI
33. study question is never auto-sent by the static page
34. question export uses text/plain rather than HTML
35. question input changes invalidate prior prepared text
36. question category changes invalidate prior prepared text
37. invalidated download is actually disabled
38. download requires text to exactly match current preview
39. clearing question also resets its category
40. personal question content is absent from share implementation

## Offline behaviour

41. HTML readiness and worker use identical versioned caches
42. only four reviewed public shell assets can be cached
43. service worker intercepts only GET requests
44. service worker cannot intercept cross-origin responses
45. service worker respects the registration scope
46. only app homepage navigation has offline fallback
47. offline fallback reads from versioned static cache
48. worker evicts previous-version static caches
49. worker has no personal-data or authorization storage
50. offline-ready status needs cache AND active controller

## Package integrity

51. fingerprints list exactly five permitted public payloads
52. index.html SHA-256 fingerprint matches current bytes
53. manifest SHA-256 fingerprint matches current bytes
54. service worker SHA-256 fingerprint matches current bytes
55. 192px icon SHA-256 fingerprint matches current bytes
56. 512px icon SHA-256 fingerprint matches current bytes
57. 192px icon is nontrivial PNG file
58. 512px icon is nontrivial PNG file
59. downloadable static root has only exact eight reviewed files
60. manifest confines app identity and launch to relative site path

## Public HTTP headers

61. public preview robots header disables indexing
62. HTML robots meta also disables indexing
63. MIME type sniffing must be disabled
64. referrer leakage is disabled
65. framing is denied
66. camera and microphone permissions disabled
67. CSP blocks unexpected resource types by default
68. CSP forbids third-party network calls
69. CSP denies frame ancestors
70. critical HTML/SW/manifest each get no-cache revalidation

## Manual review deployment

71. static draft release is opt-in via manual dispatch
72. static draft release depends on successful static browser job
73. draft job is explicitly gated on opt-in input
74. deployment requires GitHub protected environment
75. Netlify deploy skips root React build
76. Netlify deployment does not carry --prod flag
77. draft receipt is verified before remote attestation
78. remote attestation must precede artifact upload
79. release artifacts never upload private unfiltered CLI receipt
80. app and database jobs remain required for live staging

## Full-app safeguards

81. saved chat history is opted OUT initially
82. account switch actively clears chat
83. account switch disables history sharing
84. account switch clears unsent input
85. account switch clears private reflection
86. private page lifecycle hook remains attached
87. account-specific notebook storage keys remain separate
88. main React content provides keyboard skip navigation
89. React chat does not auto-enable history after loading saved chat
90. React route focus respects back/forward navigation

## Release evidence

91. full React build uses TypeScript then Vite
92. real Vitest suite is defined separately
93. dependency-free suite does not pretend to build React
94. real static HTTP asset verifier is present
95. real PWA browser gate remains configured in CI
96. PostgreSQL 16 is used for RLS migration integration
97. staging chat provider canary remains separate
98. security secrets scanner still runs before build
99. production compiled assets must pass dist audit
100. this batch of 100 audit contracts is CI-enforced
