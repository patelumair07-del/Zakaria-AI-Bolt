/** Route-change focus regression checks. These are source contracts, not screen-reader tests. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const header = readFileSync(new URL("../src/components/Header.tsx", import.meta.url), "utf8");
const checks = [
  ["initial page load does not steal focus", () => assert.match(app, /const shouldFocusRouteRef = useRef\(false\)/)],
  ["in-app navigation arms focus only for a different destination", () => assert.match(app, /if \(section !== activeSection\) shouldFocusRouteRef\.current = true/)],
  ["destination focus happens after the active route has rendered", () => assert.match(app, /useEffect\(\(\) => \{\s*document\.title = .*?if \(shouldFocusRouteRef\.current\) \{\s*shouldFocusRouteRef\.current = false;\s*document\.getElementById\("main-content"\)\?\.focus\(\{ preventScroll: true \}\)/s)],
  ["Back and Forward navigation arms destination focus", () => assert.match(app, /const restoreTab = \(\) => \{\s*shouldFocusRouteRef\.current = true;\s*setActiveSection\(getTabFromHash\(window\.location\.hash\)\)/)],
  ["Back and Forward listeners are cleaned up", () => assert.match(app, /removeEventListener\("popstate", restoreTab\)[\s\S]*removeEventListener\("hashchange", restoreTab\)/)],
  ["main landmark is programmatically focusable", () => assert.match(app, /<main[^>]*id="main-content" tabIndex=\{-1\}/)],
  ["skip link focuses content without replacing the route hash", () => {
    assert.match(app, /href="#main-content" onClick=\{handleSkipToContent\}/);
    assert.match(app, /event\.preventDefault\(\);\s*document\.getElementById\("main-content"\)\?\.focus\(\)/);
    assert.doesNotMatch(app.slice(app.indexOf("const handleSkipToContent"), app.indexOf("const handleLanguageChange")), /location\.hash|pushState/);
  }],
  ["mobile menu Escape returns focus to its trigger", () => assert.match(header, /event\.preventDefault\(\);\s*setMobileMenuOpen\(current => nextMobileMenuOpen\(current, "escape"\)\);\s*menuButtonRef\.current\?\.focus\(\)/)],
  ["mobile menu closes when a route changes", () => assert.match(header, /useEffect\(\(\) => \{ setMobileMenuOpen\(false\); \}, \[active\]\)/)],
];
for (const [name, run] of checks) { run(); console.log("PASS route focus: " + name); }
console.log(`Route-change focus contracts: ${checks.length}/${checks.length} passed.`);
