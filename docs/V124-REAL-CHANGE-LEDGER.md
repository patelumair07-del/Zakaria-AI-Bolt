# v124 — Real Source/UX Change Ledger

These are the identifiable changes in this release, **separate from the 100 existing/new source-contract checks**. Each should be reviewed in the v123→v124 patch, not treated as 100 user features.

1. **Privacy:** Invalidate prepared learning-question downloads immediately when its text changes.
2. **Privacy:** Invalidate prepared downloads when the topic/category changes.
3. **Privacy:** Disable the old download button when the prepared result is invalidated.
4. **Privacy:** Require the text being downloaded to exactly match the currently displayed prepared question.
5. **Privacy:** Reset the topic selector when the question is cleared.
6. **Privacy:** Prompt before replacing a nonempty private reflection with a canned writing prompt.
7. **Privacy:** Stop browser autocomplete on private reflections.
8. **Privacy:** Stop browser autocomplete on personal study questions.
9. **Privacy:** Clear the previous reflection export status on page exit/BFCache cleanup.
10. **Privacy:** Clear journey reset status on page exit/BFCache cleanup.
11. **Navigation:** Add a visibly focusable skip-to-main link for keyboard users.
12. **Navigation:** Give the static main landmark an actual focusable skip target.
13. **Navigation:** Prevent skip-link activation from changing the seven-page hash route.
14. **Navigation:** Focus the current page heading after explicit route navigation without stealing focus on initial load.
15. **Navigation:** Provide active-page aria-current state in the mobile menu.
16. **Navigation:** Close the mobile menu when Escape is pressed.
17. **Navigation:** Restore focus to the mobile menu toggle after Escape.
18. **Navigation:** Explicitly associate the mobile menu toggle with the menu it controls.
19. **Accessibility:** Expose the theme toggle state through aria-pressed.
20. **Accessibility:** Give the theme button a descriptive accessible name.
21. **Accessibility:** Respect reduced-motion system preferences in standalone preview.
22. **Accessibility:** Expose a live status when journey progress is updated.
23. **Accessibility:** Expose a live status on clearing the seven-step planner.
24. **Accessibility:** Mark the unavailable Urdu preview control with explanatory accessible text.
25. **Truthfulness:** Replace the misleading Urdu-preview alert with a truthful inline status; no claim of a working Urdu switch.
26. **Truthfulness:** Remove obsolete v119/v120 version numbers from the public website banner/title.
27. **Truthfulness:** Strengthen the footer disclosure about no live AI or prayer-time feed.
28. **Offline:** Advance service-worker public cache to v124 so old cached web assets are retired.
29. **Offline:** Keep cache revision consistent between site readiness code and actual worker.
30. **Offline:** Show a connection-lost message without implying a live feed.
31. **Offline:** Recheck cache readiness on browser online events.
32. **Offline:** Reject a cached static asset if its response is explicitly not OK.
33. **Release:** Regenerate and verify the current five reviewed static SHA-256 fingerprints.
34. **Release:** Update eight-file static ZIP packaging and CI output paths for v124.
35. **Release:** Include updated standalone Chromium interaction checks in CI.
36. **Release:** Add a 100-contract fail-closed source auditing command and require it in both app and static CI.
37. **Release:** Extend browser tests with cases for stale-download invalidation, overwrite confirmation, skip focus and mobile accessibility.
