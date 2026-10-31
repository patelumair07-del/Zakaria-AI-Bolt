import assert from 'node:assert/strict';
import { getNextJamaat, getLondonClockParts } from '../src/features/dashboard/dashboard-engine.ts';
let passed=0;
function check(name,fn){try{fn();passed++}catch(e){throw new Error(`${name}: ${e.message}`,{cause:e})}}
function times(date, extra={}){return {state:'ready', times:{serviceDate:date, sourceLabel:'Source check only',verifiedAt:`${date}T00:00:00Z`,fetchedAt:`${date}T00:00:00Z`,fajr:'05:00',zuhr:'12:45',asr:'16:00',maghrib:'18:00',isha:'19:30',jumuah:'13:00',...extra}}}
check('London spring midnight',()=>assert.equal(getLondonClockParts(new Date('2026-03-29T00:00:00Z')).date,'2026-03-29'));
check('spring hour jumps from 00:59 to 02:00',()=>assert.equal(getLondonClockParts(new Date('2026-03-29T01:00:00Z')).minutes,120));
check('spring 02:00 only one minute after 00:59',()=>{
  const val=getNextJamaat(times('2026-03-29',{fajr:'02:00',zuhr:'15:00',asr:'16:00',maghrib:'18:00',isha:'19:30'}), new Date('2026-03-29T00:59:00Z'));
  assert.equal(val?.minutesUntil,1);
});
check('spring nonexistent 01:30 must be ignored',()=>{
  const val=getNextJamaat(times('2026-03-29',{fajr:'01:30',zuhr:'15:00',asr:'16:00',maghrib:'18:00',isha:'19:30'}), new Date('2026-03-29T00:45:00Z'));
  assert.equal(val?.prayer,'zuhr');
});
check('fall first 01:30 is 30 minutes after 01:00 BST',()=>{
  const val=getNextJamaat(times('2026-10-25',{fajr:'01:30'}), new Date('2026-10-25T00:00:00Z'));
  assert.equal(val?.minutesUntil,30);
});
check('fall second 01:30 exists after 01:45 BST',()=>{
  const val=getNextJamaat(times('2026-10-25',{fajr:'01:30'}), new Date('2026-10-25T00:45:00Z'));
  assert.equal(val?.minutesUntil,45);
});
check('fall second 01:30 is 15min after 01:15 GMT',()=>{
  const val=getNextJamaat(times('2026-10-25',{fajr:'01:30'}), new Date('2026-10-25T01:15:00Z'));
  assert.equal(val?.minutesUntil,15);
});
check('fall second 01:30 passed after 01:31 GMT',()=>{
  const val=getNextJamaat(times('2026-10-25',{fajr:'01:30'}), new Date('2026-10-25T01:31:00Z'));
  assert.notEqual(val?.prayer,'fajr');
});
check('fall same 01:30 can be exactly now',()=>assert.equal(getNextJamaat(times('2026-10-25',{fajr:'01:30'}),new Date('2026-10-25T01:30:00Z'))?.minutesUntil,0));
check('late-night no next same day',()=>assert.equal(getNextJamaat(times('2026-10-25'),new Date('2026-10-25T23:00:00Z')),null));
check('fail closed on another service date',()=>assert.equal(getNextJamaat(times('2026-10-24'),new Date('2026-10-25T13:00:00Z')),null));
check('invalid now fails',()=>assert.equal(getNextJamaat(times('2026-10-25'),new Date(NaN)),null));
check('unavailable means no countdown',()=>assert.equal(getNextJamaat({state:'unavailable',reason:'missing'},new Date()),null));
check('Friday only includes Jumuah',()=>assert.equal(getNextJamaat(times('2026-10-23',{fajr:'04:00',zuhr:'12:30',jumuah:'13:00'}),new Date('2026-10-23T11:45:00Z'))?.prayer,'jumuah'));
check('Sunday does not surface Jumuah',()=>assert.notEqual(getNextJamaat(times('2026-10-25',{jumuah:'13:00'}),new Date('2026-10-25T12:45:00Z'))?.prayer,'jumuah'));
check('seconds round up to the next minute',()=>assert.equal(getNextJamaat(times('2026-10-25',{zuhr:'12:45'}),new Date('2026-10-25T12:44:30Z'))?.minutesUntil,1));
check('summer offset uses real instant',()=>assert.equal(getNextJamaat(times('2026-06-01',{fajr:'05:00'}),new Date('2026-06-01T03:30:00Z'))?.minutesUntil,30));
check('winter offset uses real instant',()=>assert.equal(getNextJamaat(times('2026-12-01',{fajr:'05:00'}),new Date('2026-12-01T04:30:00Z'))?.minutesUntil,30));
console.log(`London DST countdown v74 checks passed: ${passed}/${passed}`);
