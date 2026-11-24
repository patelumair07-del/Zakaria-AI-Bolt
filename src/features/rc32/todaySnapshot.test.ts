import {describe,it,expect} from 'vitest';
import {readTodaySnapshot} from './todaySnapshot';
describe('RC31 read-only progress compatibility',()=>{
 it('does not change source records',()=>{
  const raw=JSON.stringify({version:1,done:[true,false,false],mins:[15,20,30]});
  const data=new Map([['zakaria_revision_session_v1_hifz',raw]]);
  const v=readTodaySnapshot({getItem:k=>data.get(k)??null});
  expect(v.courses).toHaveLength(1);expect(v.courses[0].completed).toBe(1);
  expect(v.courses[0].nextTask).toContain('Sabqi');expect(data.get('zakaria_revision_session_v1_hifz')).toBe(raw);
 });
 it('flags malformed records and keeps other valid records',()=>{
  const data=new Map([['zakaria_revision_session_v1_hifz','not json'],['zakaria_revision_session_v1_arabic',JSON.stringify({version:1,done:[false,false,true],mins:[5,10,15]})]]);
  const v=readTodaySnapshot({getItem:k=>data.get(k)??null});
  expect(v.invalidKeys).toContain('zakaria_revision_session_v1_hifz');expect(v.courses[0].id).toBe('arabic');
 });
 it('fails closed when storage is unavailable',()=>{const v=readTodaySnapshot({getItem:()=>{throw Error('blocked')}});expect(v.available).toBe(false)});
});

describe('RC33 unified read-only snapshot',()=>{
 const prefix='zakaria_revision_session_v1_';
 const record=(done:boolean[],mins=[5,20,45])=>JSON.stringify({version:1,done,mins});
 it('uses the first unchecked task duration and sums only unchecked work',()=>{
  const data=new Map([[prefix+'hifz',record([true,false,true])],[prefix+'arabic',record([true,true,true])]]);
  const snapshot=readTodaySnapshot({getItem:k=>data.get(k)??null});
  expect(snapshot.courses[0]).toMatchObject({plannedMinutes:70,nextTaskMinutes:20,remainingMinutes:20});
  expect(snapshot.courses[1]).toMatchObject({nextTaskMinutes:null,remainingMinutes:0,completed:3});
 });
 it('rejects extra fields using the same schema as the editor',()=>{
  const data=new Map([[prefix+'hifz',JSON.stringify({version:1,done:[false,false,false],mins:[5,10,15],unexpected:true})]]);
  const snapshot=readTodaySnapshot({getItem:k=>data.get(k)??null});
  expect(snapshot.available).toBe(true);expect(snapshot.courses).toEqual([]);
  expect(snapshot.invalidKeys).toEqual([prefix+'hifz']);
 });
 it('preserves a readable course when the Dawah key throws',()=>{
  const snapshot=readTodaySnapshot({getItem:k=>{if(k==='zakaria_dawah_prep_v1')throw Error('blocked');return k===prefix+'hifz'?record([false,false,false]):null}});
  expect(snapshot.available).toBe(true);expect(snapshot.courses).toHaveLength(1);
  expect(snapshot.invalidKeys).toEqual(['zakaria_dawah_prep_v1']);
 });
 it('reads each compatible key exactly once without changing stored records',()=>{
  const keys:string[]=[];
  const snapshot=readTodaySnapshot({getItem:k=>{keys.push(k);return null}});
  expect(snapshot.available).toBe(true);expect(keys).toHaveLength(6);expect(new Set(keys).size).toBe(6);
 });
 it('rejects oversized valid JSON and extra Dawah fields without suppressing other courses',()=>{
  const areas=Object.fromEntries(['qualities','taleem','mashwarah','gasht','khurooj','sharing'].map(k=>[k,[false,false,false]]));
  const data=new Map([[prefix+'hifz',record([false,false,false])+' '.repeat(1024)],[prefix+'arabic',record([false,true,false])],['zakaria_dawah_prep_v1',JSON.stringify({version:1,areas,extra:0})]]);
  const snapshot=readTodaySnapshot({getItem:k=>data.get(k)??null});
  expect(snapshot.invalidKeys).toEqual([prefix+'hifz','zakaria_dawah_prep_v1']);
  expect(snapshot.courses[0]).toMatchObject({id:'arabic',nextTaskMinutes:5,remainingMinutes:50});
  expect(snapshot.dawah).toBeNull();
 });
});
