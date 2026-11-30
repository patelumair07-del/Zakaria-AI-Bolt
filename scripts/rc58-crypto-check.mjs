import assert from 'node:assert/strict';
import {encryptPortfolio,decryptPortfolio,parseEnvelope} from '../src/features/rc58/portfolioTools.mjs';
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++};const reject=async f=>{await assert.rejects(f);checks++};const throws=f=>{assert.throws(f);checks++};
const pass='synthetic-test-passphrase';
for(const raw of ['{"fixture":true}', 'عربي বাংলা اردو', 'x'.repeat(24000)]){
 const one=await encryptPortfolio(raw,pass),two=await encryptPortfolio(raw,pass);
 eq(await decryptPortfolio(one,pass),raw);eq(await decryptPortfolio(two,pass),raw);
 eq(one===two,false);eq(JSON.parse(one).salt===JSON.parse(two).salt,false);eq(JSON.parse(one).iv===JSON.parse(two).iv,false);
 eq(parseEnvelope(one).salt.length,16);eq(parseEnvelope(one).iv.length,12);eq(parseEnvelope(one).payload.length,Buffer.byteLength(raw)+16);
 await reject(()=>decryptPortfolio(one,'wrong-test-passphrase'));
 for(const field of ['salt','iv','payload']){const t=JSON.parse(one);const bytes=Buffer.from(t[field],'base64');bytes[0]^=1;t[field]=bytes.toString('base64');await reject(()=>decryptPortfolio(JSON.stringify(t),pass));}
 for(const patch of [{version:2},{iterations:1},{cipher:'AES-CBC'},{extra:true},{salt:'AAAA'},{iv:'AAAA'},{payload:'AAAA'},{payload:'!'}])throws(()=>parseEnvelope(JSON.stringify({...JSON.parse(one),...patch})));
}
for(const raw of ['', 'x'.repeat(24001), 'ع'.repeat(12001)])await reject(()=>encryptPortfolio(raw,pass));
for(const p of ['', 'short', 'x'.repeat(257)])await reject(()=>encryptPortfolio('test',p));
for(const raw of ['', '{}', 'null', '[]', 'x'.repeat(50001)])throws(()=>parseEnvelope(raw));
console.log(JSON.stringify({checks,node:process.version,realWebCrypto:true}));
