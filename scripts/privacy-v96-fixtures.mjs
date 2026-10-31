/** Synthetic fixture generator. No real passwords, contacts, accounts or user data. */
import assert from 'node:assert/strict';

const fixture = [];
const add = (family, text, flags) => fixture.push({ id: `${family}-${String(fixture.length + 1).padStart(3,'0')}`, family, text, flags });
const creds = [
  i => `password: SYNTHETIC_SECRET_${i}x`,
  i => `passcode is SYNTHETIC_${i}x`,
  i => `pin: ${String(1000+i).padStart(4,'0')}`,
  i => `api_key=FAKE_${i}abcdefghi`,
  i => `secret-key: FAKE_${i}abcdefghi`,
  i => `access token is FAKE_${i}abcdefghi`,
  i => `refresh_token=FAKE_${i}abcdefghi`,
  i => `client secret: FAKE_${i}abcdefghi`,
  i => `otp: ${String(100000+i)}`,
  i => `verification code is ${String(100000+i)}`,
  i => `2fa code: ${String(100000+i)}`,
  i => `one-time password: ${String(100000+i)}`,
  i => `github_pat_${String(i).padStart(3,'0')}${'a'.repeat(25)}`,
  i => `xoxb-${String(i).padStart(3,'0')}${'a'.repeat(19)}`,
  i => `gsk_${String(i).padStart(3,'0')}${'a'.repeat(20)}`,
  i => `sb_secret_${String(i).padStart(3,'0')}${'a'.repeat(20)}`,
  i => `-----BEGIN ${"ENCRYPTED "}PRIVATE KEY-----\nFAKE_${i}`,
  i => `-----BEGIN ${"RSA "}PRIVATE KEY-----\nFAKE_${i}`,
  i => `authorization: bearer fake.${i}.example-Token-Value`,
  i => `sk-${String(i).padStart(3,'0')}${'a'.repeat(20)}`,
];
for (let i=0;i<100;i++) add('credential',creds[i%creds.length](i), ['credential']);
for (let i=0;i<100;i++) add('email',`learner${String(i).padStart(3,'0')}+test@sample.example`,['contact']);
for (let i=0;i<100;i++) add('mobile',`07700 900 ${String(i).padStart(3,'0')}`,['contact']);
function validLuhn(value){
  const d = String(value).replace(/\D/g,''); let sum=0, dbl=false;
  for(let p=d.length-1;p>=0;p--){let n=+d[p]; if(dbl){n*=2;if(n>9)n-=9;}sum+=n; dbl=!dbl;}return sum%10===0;
}
for(let i=0;i<100;i++){
  const first15='424242'+String(i).padStart(9,'0');
  const number=Array.from({length:10},(_,d)=>first15+d).find(validLuhn);
  assert.ok(number && number.length===16);
  add('payment', number, ['payment']);
}
const deen = ['wudu','salah','zakat','sadaqah','Quran tafsir','Fajr','Asr','Maghrib','Isha','fasting','dhikr','good character','prophetic history','recitation','Islamic ethics','the five pillars','Surah Al-Ikhlas','Surah Al-Fatihah','Hajj','Umrah'];
for(let i=0;i<100;i++) add('benign',`What is ${deen[i%deen.length]}? Topic ${i+1}; Quran 2:255 and the five pillars.`,[]);
assert.equal(fixture.length,500);
assert.equal(new Set(fixture.map(x=>x.text)).size,500);
export const FIXTURES=Object.freeze(fixture);
