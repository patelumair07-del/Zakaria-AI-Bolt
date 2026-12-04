import assert from 'node:assert/strict';
import fs from 'node:fs';

const component = fs.readFileSync('src/components/OfficialContactCard.tsx', 'utf8');
let count = 0;
const check = (name, fn) => { fn(); count++; console.log('PASS', name); };

check('contact source-check date is current for this review', () => assert.match(component, /Source checked: 1 December 2026/));
check('official contact page is the cited source', () => assert.match(component, /https:\/\/www\.zakariamasjid\.org\.uk\/contact/));
check('independent-project status remains explicit', () => assert.match(component, /not the masjid's official service/));
check('changing details are directed back to the official site', () => assert.match(component, /Contact information can change; confirm on the official site before travelling/));
check('unverified facilities and live timings are not implied', () => assert.match(component, /Parking, accessibility, women's facilities and current opening\/iqamah times are not verified here/));

console.log(`\n${count}/${count} official-contact freshness checks passed.`);
