import assert from 'node:assert/strict';
import { parsePrayerTimetableHtml } from '../supabase/functions/_shared/official-live-data.ts';
let checks=0;
function check(name,fn){fn();checks++;console.log('PASS '+name);}
const date='2026-10-27';
const template=(cells,heading='27 October 2026')=>`<h1>${heading}</h1><table>
<tr><th>Prayer</th><th>Begins</th><th>Jamaat</th></tr>
<tr><td>Fajr</td><td>${cells.fajr ?? '05:25'}</td><td>06:45</td></tr>
<tr><td>Zuhr</td><td>12:10</td><td>13:30</td></tr>
<tr><td>Asr</td><td>15:20</td><td>16:15</td></tr>
<tr><td>Maghrib</td><td>17:45</td><td>17:45</td></tr>
<tr><td>Isha</td><td>19:15</td><td>20:00</td></tr>
</table>`;
const parse=html=>parsePrayerTimetableHtml(html,date);
check('valid 24-hour prayer rows remain accepted',()=>assert.equal(parse(template({}))?.rows.length,5));
check('midnight 00:05 accepts a proper 24-hour minute',()=>assert.equal(parse(template({fajr:'00:05'}))?.rows[0].begins,'00:05'));
check('0:05 accepts an unpadded valid 24-hour time',()=>assert.equal(parse(template({fajr:'0:05'}))?.rows[0].begins,'0:05'));
check('midnight 00:60 rejected',()=>assert.equal(parse(template({fajr:'00:60'})),null));
check('malformed 12:99 pm rejected',()=>assert.equal(parse(template({fajr:'12:99 pm'})),null));
check('malformed 23:77 rejected',()=>assert.equal(parse(template({fajr:'23:77'})),null));
check('malformed 05:60 rejected',()=>assert.equal(parse(template({fajr:'05:60'})),null));
check('malformed 5.99 am rejected',()=>assert.equal(parse(template({fajr:'5.99 am'})),null));
check('12:59 pm is a valid 12-hour time',()=>assert.equal(parse(template({fajr:'12:59 pm'}))?.rows[0].begins,'12:59 pm'));
check('24:00 invalid in normal 24-hour syntax',()=>assert.equal(parse(template({fajr:'24:00'})),null));
check('12-hour 13:00 pm invalid',()=>assert.equal(parse(template({fajr:'13:00 pm'})),null));
check('numeric gibberish cannot be converted to a prayer time',()=>assert.equal(parse(template({fajr:'9999'})),null));
check('date mismatch still fails closed',()=>assert.equal(parse(template({},'26 October 2026')),null));
check('fajar alias is accepted as Fajr when all other records exist',()=>assert.equal(parse(template({}).replace('<td>Fajr</td>','<td>Fajar</td>'))?.rows[0].name,'Fajr'));
check('dhuhr alias is accepted as Zuhr without inventing a second prayer',()=>assert.ok(parse(template({}).replace('<td>Zuhr</td>','<td>Dhuhr</td>'))?.rows.some(x=>x.name==='Zuhr')));
check('duplicate required prayer label fails closed',()=>assert.equal(parse(template({}).replace('<td>Asr</td>','<td>Fajr</td>')),null));
check('date only after table cannot validate an undated prayer table',()=>{
  const html=template({}).replace('<h1>27 October 2026</h1>','')+'<footer>27 October 2026</footer>';
  assert.equal(parse(html),null);
});
check('unrelated remote dated news cannot validate undated timetable',()=>{
  const html='<article>27 October 2026 Community news</article>'+('x'.repeat(2100))+template({}).replace('<h1>27 October 2026</h1>','');
  assert.equal(parse(html),null);
});
check('the date immediately preceding the table is checked',()=>{
  const html='<article>27 October 2026</article><h1>26 October 2026</h1>'+template({}).replace('<h1>27 October 2026</h1>','');
  assert.equal(parse(html),null);
});
console.log(`Prayer-time parser edge cases: ${checks}/${checks} passed; synthetic HTML only.`);
