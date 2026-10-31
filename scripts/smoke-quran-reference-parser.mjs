import assert from 'node:assert/strict';
import { parseNumericQuranReference } from '../supabase/functions/_shared/quran-reference.ts';

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS ${name}`);
}
const valid = (surah, ayah) => surah >= 1 && surah <= 114 && ayah >= 1 && ayah <= 286;

check('parses a bare surah:ayah reference', () => {
  assert.deepEqual(parseNumericQuranReference('Explain 2:255 please', valid), { surah: 2, ayah: 255 });
});
check('parses an explicitly labelled reference', () => {
  assert.deepEqual(parseNumericQuranReference('Surah 3 verse 15', valid), { surah: 3, ayah: 15 });
});
check('rejects a clock time followed by PM', () => {
  assert.equal(parseNumericQuranReference("The class is at 3:15 PM after the Qur'an lesson", valid), null);
});
check('rejects a clock time introduced by at', () => {
  assert.equal(parseNumericQuranReference('Please remind me at 3:15', valid), null);
});
check('does not reject a real verse merely because another time appears later', () => {
  assert.deepEqual(parseNumericQuranReference('Explain verse 3:15, then class starts at 4 PM', valid), { surah: 3, ayah: 15 });
});
check('rejects an out-of-range reference using caller-provided validation', () => {
  assert.equal(parseNumericQuranReference('114:7', (surah, ayah) => surah === 114 && ayah <= 6), null);
});
console.log(`\n${passed}/${passed} shared Qur'an-reference parser smoke assertions passed.`);
