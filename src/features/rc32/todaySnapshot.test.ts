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
