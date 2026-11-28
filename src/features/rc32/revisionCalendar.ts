/** Personal calendar export only. Does not write storage or contact servers. */
export type CourseName='hifz'|'naazirah'|'alimiyyah'|'sanatayn'|'arabic';
export const COURSE_NAMES:Record<CourseName,string>={hifz:'Hifz',naazirah:'Naazirah',alimiyyah:'Alimiyyah',sanatayn:'Sanatayn',arabic:'Arabic'};
export function normaliseRevisionCourse(value:string|null):CourseName{
 return value!==null&&Object.prototype.hasOwnProperty.call(COURSE_NAMES,value)?value as CourseName:'hifz';
}
export interface RevisionInput {course:CourseName; date:string; time:string; minutes:number; sessions:number}
export function localDateString(now=new Date()):string{return now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0')}
function utc(d:Date){return d.getUTCFullYear()+String(d.getUTCMonth()+1).padStart(2,'0')+String(d.getUTCDate()).padStart(2,'0')+'T'+String(d.getUTCHours()).padStart(2,'0')+String(d.getUTCMinutes()).padStart(2,'0')+String(d.getUTCSeconds()).padStart(2,'0')+'Z'}
function escapeIcs(s:string){return s.replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n')}
export function makeRevisionCalendar(input:RevisionInput,now=new Date()):string{
 const {course,date,time,minutes,sessions}=input;
 if(!Object.prototype.hasOwnProperty.call(COURSE_NAMES,course)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||![15,30,45,60].includes(minutes)||![1,2,3,4].includes(sessions))throw Error('Choose a valid course, date, time, duration and weekly sessions.');
 const [y,m,d]=date.split('-').map(Number),[h,min]=time.split(':').map(Number);
 const first=new Date(y,m-1,d,h,min);
 if(y<2025||y>2100||first.getFullYear()!==y||first.getMonth()!==m-1||first.getDate()!==d||first.getHours()!==h||first.getMinutes()!==min)throw Error('Invalid local date or clock-change time.');
 if(first.getTime()<now.getTime()-60000)throw Error('Choose a future session.');
 const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Zakaria AI Independent Prototype//Personal Revision//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
 for(let i=0;i<sessions;i++){
  const start=new Date(y,m-1,d+7*i,h,min);
  if(start.getHours()!==h||start.getMinutes()!==min)throw Error('One session falls in an unavailable local time.');
  const end=new Date(start.getTime()+minutes*60000);
  rows.push('BEGIN:VEVENT','UID:zakaria-personal-'+start.getTime()+'-'+course+'@local.invalid','DTSTAMP:'+utc(now),'DTSTART:'+utc(start),'DTEND:'+utc(end),'SUMMARY:'+escapeIcs('Personal '+COURSE_NAMES[course]+' revision'),'DESCRIPTION:'+escapeIcs('Self-selected revision, not an official class or teacher assignment.'),'STATUS:TENTATIVE','END:VEVENT');
 }
 rows.push('END:VCALENDAR');return rows.join('\r\n')+'\r\n';
}
