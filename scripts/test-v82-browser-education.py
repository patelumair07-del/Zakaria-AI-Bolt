"""Test actual Chromium execution of compiled pure review/quiz engines, not React UI."""
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
bundle = subprocess.run(['node', 'scripts/build-v82-browser-core.mjs'], cwd=root, capture_output=True, text=True, check=True).stdout
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page()
    page.set_content('<!doctype html><html><title>Zakaria AI v82 engine verification</title><body><main>Offline test fixture only</main></body></html>')
    page.add_script_tag(content=bundle)
    output = page.evaluate('''() => {
     const { review, quiz } = window.__zakariaV82;
     const good=review.checkSourceReference("Qur'an 2:255");
     const bad=review.checkSourceReference('2:287');
     const report=review.formatPrivateSourceReview({reference:'2:255',notes:'manual check',completed:[true,true,true,true]});
     const cards=Array.from({length:114},(_,i)=>quiz.makeSurahPracticeQuestion(i));
     return {
       good: good.kind==='quran-reference' && good.surah===2 && good.ayah===255,
       bad: bad.kind==='invalid-quran-reference',
       unverified: report.includes('UNVERIFIED') && report.includes('NOT an authenticity certificate'),
       tenCards: cards.length===114 && cards.every(q=>q && q.choices.length===4),
       uniqueAnswers: cards.every(q=>new Set(q.choices.map(x=>x.number)).size===4),
       onlyKnownSurahs: cards.every(q=>q.choices.find(x=>x.number===q.correctNumber)),
       maliciousTextManual: review.checkSourceReference('<script>alert(1)</script>').kind==='manual-review',
     };
    }''')
    for name, result in output.items():
        assert result, name
        print('PASS browser:', name)
    browser.close()
print(f'PASS: {len(output)}/{len(output)} Chromium compiled-engine checks (not the React app)')
