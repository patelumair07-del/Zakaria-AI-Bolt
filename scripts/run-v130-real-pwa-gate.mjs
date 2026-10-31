/** Bounded runner for the ACTUAL service-worker install/offline reload test.
 * A timeout/BLOCKED is not success, and CI remains red until a real pass.
 */
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const inner = fileURLToPath(new URL('./smoke-v121-real-pwa-browser.mjs', import.meta.url));
// Two isolated headless-Chromium startup attempts plus the REAL offline checks.
// Timeouts still fail closed; this never substitutes a simulated result.
export const MAX_PWA_GATE_MS = 105_000;
export function classifyPwaResult({exitCode, signal, timedOut, output}) {
  if (timedOut) return {status:'blocked',message:'Real Chromium PWA test timed out before completion.'};
  if (exitCode===0 && /real Chromium SW\+CacheStorage offline verification: 12\/12 passed/.test(output)) return {status:'passed',message:'Actual loopback Chromium service worker/offline reload passed; NOT HTTPS, Android or React.'};
  if (exitCode===0) return {status:'failed',message:'Browser exited successfully without required test assertions.'};
  if (/BLOCKED BROWSER NAVIGATION|chrome-error:\/\/chromewebdata\/|BLOCKED: Chrome\/Chromium unavailable/.test(output)) return {status:'blocked',message:'Chromium could not reach the local PWA or did not start.'};
  return {status:'failed',message:`Real PWA check did not pass (exit=${String(exitCode)}, signal=${signal ? 'yes':'no'}).`};
}
export function main() {
  return new Promise(resolveResult=>{
    let timedOut=false, output='';
    const child=spawn(process.execPath,[inner],{stdio:['ignore','pipe','pipe'],env:process.env,detached:process.platform !== 'win32'});
    const onData=chunk=>{const str=String(chunk);output=(output+str).slice(-12000);process.stdout.write(str);};
    child.stdout.on('data',onData);child.stderr.on('data',onData);
    const deadline=setTimeout(()=>{
      timedOut=true;
      // Kill the detached process group as well as Chromium it spawned.
      // Without this a CI timeout can leave Chrome and temporary profiles alive.
      try { if (process.platform !== 'win32' && child.pid) process.kill(-child.pid,'SIGKILL');
        else child.kill('SIGKILL'); } catch { try {child.kill('SIGKILL')}catch{} }
    },MAX_PWA_GATE_MS);
    child.once('error',()=>{clearTimeout(deadline);console.error('BLOCKED: browser probe failed to start.');resolveResult(2)});
    child.once('close',(exitCode,signal)=>{
      clearTimeout(deadline);
      const result=classifyPwaResult({exitCode,signal,timedOut,output});
      console.log(`${result.status.toUpperCase()}: ${result.message}`);
      resolveResult(result.status==='passed'?0:2);
    });
  });
}
if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code=>{process.exitCode=code}).catch(()=>{process.exitCode=2});
}
