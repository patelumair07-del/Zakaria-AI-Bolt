import {describe,it,expect} from 'vitest';
import {makeRevisionCalendar} from './revisionCalendar';
describe('RC32 personal calendar',()=>{
 it('preselects supported course links and safely defaults unknown values',async()=>{
  const {normaliseRevisionCourse}=await import('./revisionCalendar');
  expect(normaliseRevisionCourse('alimiyyah')).toBe('alimiyyah');
  expect(normaliseRevisionCourse('naazirah')).toBe('naazirah');
  expect(normaliseRevisionCourse('unknown')).toBe('hifz');
  expect(normaliseRevisionCourse(null)).toBe('hifz');
 });
 it('produces independent events without online requests',()=>{
  const ics=makeRevisionCalendar({course:'hifz',date:'2030-06-05',time:'18:00',minutes:30,sessions:2},new Date(2026,10,23));
  expect((ics.match(/BEGIN:VEVENT/g)||[]).length).toBe(2);
  expect(ics).toContain('not an official class');
  expect(ics).toContain('STATUS:TENTATIVE');
 });
 it('rejects invalid dates',()=>{expect(()=>makeRevisionCalendar({course:'hifz',date:'2030-02-30',time:'18:00',minutes:30,sessions:1},new Date(2026,10,23))).toThrow()});
 it('rejects unsupported course and durations',()=>{expect(()=>makeRevisionCalendar({course:'fake' as never,date:'2030-06-05',time:'18:00',minutes:99,sessions:1},new Date(2026,10,23))).toThrow()});
});
