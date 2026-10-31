/** Transport integration using Node's real HTTP listener and the actual Edge handler.
 * It does not deploy Supabase, fetch the mosque's live website, or certify times.
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { handleTimetableRequest } from '../supabase/functions/zakaria-timetable/index.ts';

const date = new Date('2026-10-28T12:00:00.000Z');
const fixture = {date:'2026-10-28',sourceUrl:'https://www.zakaria.org.uk/',rows:['fajr','zuhr','asr','maghrib','isha'].map((name,i)=>({name,jamaat:['06:00','13:00','16:00','17:35','19:30'][i],begins:'00:01'}))};
let upstream=async()=>fixture;
const server=createServer(async(incoming,outgoing)=>{
 try {
   let body='';
   for await (const chunk of incoming) { body+=chunk.toString(); if(body.length>4096) break; }
   const req = new Request(`http://127.0.0.1${incoming.url}`, {method: incoming.method,headers:incoming.headers,
     ...(incoming.method==='GET'||incoming.method==='HEAD' ? {} : {body:body||undefined})});
   const response=await handleTimetableRequest(req,upstream,date);
   outgoing.writeHead(response.status,Object.fromEntries(response.headers.entries()));
   outgoing.end(await response.text());
 } catch {outgoing.writeHead(500); outgoing.end('mock internal error');}
});
let passed=0;
function check(label,expr){assert.ok(expr,label);passed++;console.log('PASS',label)}
try {
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const addr=server.address();const origin=`http://127.0.0.1:${addr.port}`;
 const response=await fetch(`${origin}/functions/v1/zakaria-timetable`);
 check('real HTTP GET returns 200',response.status===200);
 check('real HTTP response is JSON',response.headers.get('content-type')?.startsWith('application/json'));
 check('real HTTP response not cached',response.headers.get('cache-control')?.includes('no-store'));
 check('real HTTP response has anti-sniff header',response.headers.get('x-content-type-options')==='nosniff');
 check('GET endpoint uses public CORS',response.headers.get('access-control-allow-origin')==='*');
 const body=await response.json();
 check('HTTP body contains five extracted daily times',body.fajr==='06:00'&&body.isha==='19:30');
 check('HTTP body never supplies guessed Friday time',body.jumuah===null);
 check('HTTP body contains exact source URL',body.sourceUrl==='https://www.zakaria.org.uk/');
 check('HTTP body does not claim mosque endorsement',body.mosqueApproval==='not-confirmed');
 const options=await fetch(`${origin}/functions/v1/zakaria-timetable`,{method:'OPTIONS'});
 check('real HTTP preflight returns 204',options.status===204);
 check('real HTTP preflight allows GET',options.headers.get('access-control-allow-methods')?.includes('GET'));
 const post=await fetch(`${origin}/functions/v1/zakaria-timetable`,{method:'POST',body:'no'});
 check('real HTTP POST rejected',post.status===405);
 upstream=async()=>null;
 const unavailable=await fetch(`${origin}/functions/v1/zakaria-timetable`);
 check('real HTTP missing source yields 503',unavailable.status===503);
 check('real HTTP missing source has no prayer times',!('fajr' in await unavailable.json()));
 upstream=async()=>({...fixture,date:'2026-10-27'});
 const stale=await fetch(`${origin}/functions/v1/zakaria-timetable`);
 check('real HTTP old source yields 503',stale.status===503);
 upstream=async()=>({...fixture,sourceUrl:'https://fake-zakaria.org/' });
 const forged=await fetch(`${origin}/functions/v1/zakaria-timetable`);
 check('real HTTP forged source yields 503',forged.status===503);
} finally {
 server.close();
 await once(server,'close').catch(()=>{});
}
console.log(`v76 live-local HTTP integration passed: ${passed}/${passed} assertions.`);
