/** Explicit fail-closed CI prerequisite for compiled browser tests. */
import { selectStagingBrowser } from './smoke-staging-browser.mjs';
const browser = selectStagingBrowser();
if (!browser) {
  console.error('BLOCKED: No working Chrome/Chromium browser detected. Provision one in CI before trusting browser smoke tests.');
  process.exitCode = 2;
} else {
  console.log(`PASS: Chrome/Chromium browser executable available: ${browser}`);
}
