/** Real stream-level tests; no mocks, network or npm packages. */
import assert from 'node:assert/strict';
import { readBoundedJsonRequest } from '../supabase/functions/_shared/bounded-json-request.ts';
let passed = 0;
function check(name, actual, expected) { assert.deepEqual(actual, expected, name); passed++; }
const endpoint = 'https://test.invalid/functions/v1/zakaria-ai-chat';
function request(bytes, headers = {}) {
  return new Request(endpoint, {method:'POST',headers,body:bytes});
}
function streaming(chunks, headers = {}, hang = false) {
  let index = 0;
  const body = new ReadableStream({
    pull(controller) {
      if (index < chunks.length) controller.enqueue(chunks[index++]);
      else if (!hang) controller.close();
      // Leave the stream open indefinitely when hang=true.
    },
    cancel() {},
  });
  return new Request(endpoint, { method:'POST',headers,body,duplex:'half' });
}
const json = JSON.stringify({message:'What is Fajr?'});
const bytes = new TextEncoder().encode(json);
let answer = await readBoundedJsonRequest(request(json));
check('valid JSON success',answer.ok,true);
check('valid JSON content',answer.value?.message,'What is Fajr?');
answer = await readBoundedJsonRequest(request(json, {'content-length':String(bytes.length)}));
check('matching content-length accepted',answer.ok,true);
answer = await readBoundedJsonRequest(request(json, {'content-length':String(bytes.length-1)}));
check('short declared length rejected',answer.status,400);
check('short declared length message',answer.error,'Incomplete request payload.');
answer = await readBoundedJsonRequest(request(json, {'content-length':String(bytes.length+1)}));
check('long declared length rejected',answer.status,400);
for(const header of ['-1','abc','1.5','NaN','Infinity','9007199254740993']) {
  answer = await readBoundedJsonRequest(request(json, {'content-length':header}));
  check(`malformed content-length ${header}`,answer.status,400);
}
answer = await readBoundedJsonRequest(request(json, {'content-length':'999999'}),100);
check('oversized predeclared request rejected',answer.status,413);
answer = await readBoundedJsonRequest(request(json),bytes.byteLength-1);
check('actual oversize rejected despite missing header',answer.status,413);
answer = await readBoundedJsonRequest(streaming([bytes.subarray(0,5),bytes.subarray(5,12),bytes.subarray(12)]));
check('segmented request accepted',answer.ok,true);
check('segmented data intact',answer.value?.message,'What is Fajr?');
answer = await readBoundedJsonRequest(request('{not json'));
check('invalid JSON rejected',answer.status,400);
answer = await readBoundedJsonRequest(request(new Uint8Array([0x7b,0x22,0xff,0x22,0x3a,0x31,0x7d])));
check('invalid UTF-8 rejected',answer.status,400);
answer = await readBoundedJsonRequest(request(''));
check('empty JSON body rejected',answer.status,400);
// A stream that never resolves must not pin the Edge handler indefinitely.
const slow = streaming([bytes.subarray(0,8)], {}, true);
answer = await readBoundedJsonRequest(slow, 1024, 25);
check('slow upload fails with timeout',answer.status,408);
check('slow upload gives safe retry message',answer.error,'Request upload timed out. Please retry.');
for(const [size,time] of [[0,100],[-1,100],[1,0],[1,-1],[1,1.2]]) {
  await assert.rejects(readBoundedJsonRequest(request(json),size,time),/Invalid request body read limits/);
  passed++;
}
console.log(`v90 bounded request stream checks passed: ${passed}/${passed} checks`);
