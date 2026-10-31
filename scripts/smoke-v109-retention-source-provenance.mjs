/** v109 checks on canonical v108 merge + privacy copy and source provenance. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as copy from '../src/features/account-deletion-messages.ts';
let n=0;
const check=(truth,description)=>{assert.ok(truth,description);n++;};
const read=async f=>readFile(new URL('../'+f,import.meta.url),'utf8');
const [account,privacy,help,community,card,visitor,register,edge,guard,nav,sha,client]=await Promise.all([
 'src/components/AccountPanel.tsx','src/components/PrivacyNotice.tsx','src/components/HelpAndPrivacy.tsx',
 'src/components/CommunityHub.tsx','src/components/OfficialContactCard.tsx','src/components/VisitorGuide.tsx',
 'docs/FACTS-AND-RETENTION-v109.md','supabase/functions/zakaria-account-delete/index.ts',
 'supabase/functions/_shared/account-delete-guard.ts','src/features/navigation/main-pages.ts',
 'scripts/smoke-v107-safeguarding-triage.mjs','src/features/account-api.ts'
].map(read));
for(const [name,value] of Object.entries(copy)) {
 check(typeof value==='string'&&value.length>70,`retention copy ${name} is a substantial string`);
 check(/(backup|backups)/i.test(value),`retention ${name} mentions backups`);
 check(/(browser|local)/i.test(value),`retention ${name} mentions local data`);
 check(!/all (your|personal|user) data (has been |is |was )?(permanently )?deleted/i.test(value),`retention ${name} does not guarantee total erasure`);
}
check(account.includes('ACCOUNT_DELETION_SUCCESS'), 'success message uses central retention copy');
check(account.includes('ACCOUNT_DELETION_WARNING'), 'before-delete warning uses central copy');
check(account.indexOf('await deleteAccount(fresh)')<account.indexOf('setNotice(ACCOUNT_DELETION_SUCCESS)'), 'no success message before confirmed API response');
check(/finally\s*\{ setDeletePassword\(""\); setBusy\(false\); \}/.test(account),'clears password field after success or failure');
check(!account.includes('Your profile and saved conversations are deleted with the account.'),'old overclaim eliminated');
check(!account.includes('This deletes your Supabase account and, through the database cascade, your profile and saved conversations.'),'old pre-delete overclaim eliminated');
check(privacy.includes('ACCOUNT_DELETION_RETENTION_NOTICE'),'privacy notice reuses source of truth');
check(help.includes('ACCOUNT_DELETION_RETENTION_NOTICE'),'help page reuses source of truth');
check(help.includes('Does deleting my account erase every copy of my data?'),'help has clear account-deletion question');
check(edge.includes('hasRecentInteractiveLogin'),'v108 step-up still present');
check(edge.includes('isDeletionConfirmed'),'v108 server confirmation still present');
check(edge.includes('reserve_account_deletion_attempt'),'v110 shared account deletion limiter present');
check(guard.includes('RECENT_LOGIN_WINDOW_SECONDS = 300'),'v108 five-minute threshold retained');
check(client.includes('"DELETE"')||client.includes("'DELETE'"),'client still sends confirmation');
check(sha.includes('mustSupport'),'Claude merged disclosure test still present');
check(community.includes('OfficialContactCard'),'Community surfaces only cited contacts');
check(card.includes('29 October 2026'),'contact facts date-labelled');
check(card.includes('https://www.zakariamasjid.org.uk/contact'),'contact uses exact official source');
for(const value of ['2 Chapel Street','WF12 9NQ','01924 461427','39 Warren Street','WF12 9LX','01924 925915']) check(card.includes(value),`official contact: ${value}`);
check(/not the masjid's official service/i.test(card),'no endorsement inferred');
check(/Parking, accessibility, women.s facilities and current opening\/iqamah times are not verified/.test(card),'contact card avoids facilities/time overclaim');
check(visitor.includes('not verified here'),'visitor guide keeps unverified disclaimer');
check(visitor.includes('https://www.zakariamasjid.org.uk/contact'),'visitor guide links to source');
for(const phrase of ['UNVERIFIED','parking','Step-free','Women','Jumu','retention','logs','backups','Source quality hazard','2026-10-29']) check(register.includes(phrase),`evidence register covers ${phrase}`);
check((nav.match(/\{ id: \"/g)||[]).length===7,'seven and only seven top-level nav destinations');
for(const label of ['Daily reflection','Your journey','Ask Zakaria AI','Explore','How it works','Community','Start here']) check(nav.includes(label),`main tab retained: ${label}`);
console.log(`v109 account retention + official fact provenance passed: ${n}/${n} checks.`);
console.log(`SUITE PASS: ${n}/${n}`);
