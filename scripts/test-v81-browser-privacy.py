#!/usr/bin/env python3
"""Chromium executes actual compiled Salah/guard modules under a restricted
about:blank context. Not a React build; browser localStorage is intentionally
inaccessible in this environment. Do not present as a full UI test.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
checks = 0

def check(value, description):
    global checks
    assert value, description
    checks += 1

with TemporaryDirectory(prefix='zakaria-v81-browser-') as dirname:
    build = Path(dirname)
    subprocess.run(['tsc', '--target', 'ES2022', '--module', 'ESNext', '--moduleResolution', 'Bundler',
                    '--strict', '--skipLibCheck', '--lib', 'ES2022,DOM', '--outDir', str(build),
                    'src/features/salah-tracker/ledger.ts', 'src/features/private-archive-guard.ts'],
                   cwd=ROOT, check=True, capture_output=True, text=True)
    ledger = build / 'salah-tracker' / 'ledger.js'
    guard = build / 'private-archive-guard.js'
    check(ledger.exists(), 'actual TypeScript ledger compiled')
    check(guard.exists(), 'actual archive guard compiled')
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=['--no-sandbox'])
        page = browser.new_page()
        page.set_content('<!doctype html><html><body><h1>Engine test only</h1></body></html>')
        page.evaluate("""async ({ledger, guard}) => {
            const load=async src => await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
            window.__zakariaL=await load(ledger);
            window.__zakariaG=await load(guard);
        }""", {'ledger':ledger.read_text(),'guard':guard.read_text()})
        result = page.evaluate("""() => {
            const L=window.__zakariaL, G=window.__zakariaG;
            const now=new Date('2026-10-28T18:00:00Z');
            const today='2026-10-28';
            const accountA='4a6d1283-16c1-44a1-99ff-aabea20391d2';
            const accountB='6a6d1283-16c1-44a1-99ff-aabea20391d2';
            const a=L.salahStorageKey(accountA), b=L.salahStorageKey(accountB), guest=L.salahStorageKey(null);
            let ledger=L.updateSalahLedger(L.emptySalahLedger(), today, 'asr', true, now);
            const encoded=L.serialiseSalahLedger(ledger, now);
            const restored=L.parseSalahLedger(encoded, now);
            const privacy=G.createPrivateArchiveGuard();
            const ticket=privacy.begin();
            privacy.invalidate();
            return {
                keysDistinct:a!==b && b!==guest && a!==guest,
                count:L.trackedCount(restored,today),
                bst:L.londonDay(new Date('2026-07-01T23:30:00Z')),
                march:L.londonDay(new Date('2026-03-29T23:40:00Z')),
                autumn:L.londonDay(new Date('2026-10-25T01:30:00Z')),
                window:L.recentLondonDays(now).length,
                invalidated:!privacy.isCurrent(ticket,true),
                savedCheckmark:restored.days[today][0],
                injected:L.parseSalahLedger(JSON.stringify({version:1,enabled:true,days:{'2026-10-28':['<img onerror=alert(1)>']}}),now),
                oldExcluded:L.parseSalahLedger(JSON.stringify({version:1,enabled:true,days:{'2026-10-20':['fajr']}}),now),
                visibleBeforeHide:(()=>{const g=G.createPrivateArchiveGuard();const t=g.begin();return g.isCurrent(t,true)&&!g.isCurrent(t,false)})(),
                disposal:(()=>{const g=G.createPrivateArchiveGuard();const t=g.begin();g.dispose();return !g.isCurrent(t,true)})(),
                removal:(()=>{const next=L.updateSalahLedger(ledger,today,'asr',false,now);return L.trackedCount(next,today)===0})(),
            };
        }""")
        check(result['keysDistinct'], 'account id key separation in browser engine')
        check(result['count']==1, 'one completed prayer recorded')
        check(result['bst']=='2026-07-02', 'British Summer Time conversion')
        check(result['march']=='2026-03-30', 'spring DST rollover')
        check(result['autumn']=='2026-10-25', 'autumn DST ambiguity')
        check(result['window']==7, 'fixed 7-day date window')
        check(result['invalidated'], 'revoked async decryption cannot commit')
        check(result['savedCheckmark']=='asr', 'browser serialization round-trip')
        check(result['injected'] is None, 'malicious JSON prayer rejected')
        check(result['oldExcluded']['days']=={}, 'expired day excluded')
        check(result['visibleBeforeHide'], 'tab visibility commit guard')
        check(result['disposal'], 'component unmount invalidates token')
        check(result['removal'], 'uncheck removes prayer')
        browser.close()
print(f'PASS: {checks}/{checks} Chromium compiled-engine checks. No localStorage or React UI was tested.')
