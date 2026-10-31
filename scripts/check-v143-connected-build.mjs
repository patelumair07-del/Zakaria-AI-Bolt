/**
 * v143 connected React staging build: preflight and compiled-output proof.
 * This script NEVER contacts Supabase, Groq, or the Internet and never prints
 * the public API key. It checks the exact public project binding built by Vite.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSupabaseBrowserConfig } from '../src/features/auth-client-security.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const PROJECT_REF = /^[a-z0-9]{20,32}$/;
const SERVER_SECRETS = /\bsb_secret_[A-Za-z0-9_-]{8,}|\bgsk_[A-Za-z0-9]{20,}|\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/i;
const PROJECT_URL = /https:\/\/[a-z0-9]{20,32}\.supabase\.(?:co|in)(?![a-z0-9.-])/g;
const JS_ENTRY = /<script\b[^>]*\bsrc=["'](\/assets\/[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{6,}\.js)["'][^>]*>/gi;

export function validateConnectedConfig({ url, publicKey, expectedRef }) {
  if (typeof expectedRef !== 'string' || !PROJECT_REF.test(expectedRef)) {
    throw new Error('BLOCKED: expected staging project ref is missing or malformed');
  }
  let connection;
  try { connection = validateSupabaseBrowserConfig(url, publicKey, false); }
  catch { throw new Error('BLOCKED: staging public Supabase URL/key is missing or unsafe'); }
  const host = new URL(connection.url).hostname;
  if (host !== `${expectedRef}.supabase.co` && host !== `${expectedRef}.supabase.in`) {
    throw new Error('BLOCKED: staging Supabase project does not match approved project ref');
  }
  return connection.url;
}

export function inspectCompiledStaging(distDir, expectedOrigin) {
  const index = readFileSync(join(distDir, 'index.html'), 'utf8');
  if (index.length > 512 * 1024) throw new Error('BLOCKED: compiled HTML shell oversized');
  const entries = [...index.matchAll(JS_ENTRY)].map(hit => hit[1]);
  if (entries.length !== 1) throw new Error('BLOCKED: expected exactly one compiled React entrypoint');
  const assetDir = join(distDir, 'assets');
  const scripts = readdirSync(assetDir).filter(name => /^[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{6,}\.js$/.test(name));
  if (!scripts.includes(entries[0].split('/').at(-1))) throw new Error('BLOCKED: main React entrypoint is missing');
  if (scripts.length < 1 || scripts.length > 32) throw new Error('BLOCKED: unexpected React bundle count');
  let total = 0;
  const origins = new Set();
  for (const script of scripts) {
    const data = readFileSync(join(assetDir, script));
    total += data.byteLength;
    if (data.byteLength > 8 * 1024 * 1024 || total > 32 * 1024 * 1024) {
      throw new Error('BLOCKED: compiled React assets exceed bounded audit size');
    }
    const text = data.toString('utf8');
    if (SERVER_SECRETS.test(text)) throw new Error('BLOCKED: possible private server key in public React JavaScript');
    for (const origin of text.match(PROJECT_URL) ?? []) origins.add(origin);
  }
  if (origins.size !== 1 || !origins.has(expectedOrigin)) {
    throw new Error('BLOCKED: compiled React bundle is not bound to exactly the approved staging project');
  }
  return { entrypointFound: true, scriptCount: scripts.length, projectBindingVerified: true };
}

export function checkConnectedBuild({ url, publicKey, expectedRef, distDir, phase }) {
  const expectedOrigin = validateConnectedConfig({ url, publicKey, expectedRef });
  if (phase === 'source') return { configurationVerified: true, compiledVerified: false };
  if (phase !== 'dist') throw new Error('BLOCKED: use --source or --dist only');
  const compiled = inspectCompiledStaging(resolve(distDir ?? join(root, 'dist')), expectedOrigin);
  return { configurationVerified: true, compiledVerified: true, ...compiled };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    const phase = process.argv.includes('--source') ? 'source' : process.argv.includes('--dist') ? 'dist' : 'invalid';
    const result = checkConnectedBuild({
      url: process.env.VITE_SUPABASE_URL,
      publicKey: process.env.VITE_SUPABASE_ANON_KEY,
      expectedRef: process.env.ZAKARIA_STAGING_EXPECTED_PROJECT_REF,
      phase,
    });
    console.log(`PASS v143 connected staging ${phase} guard: configuration=${result.configurationVerified}, compiled=${result.compiledVerified}. Public key not logged.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'BLOCKED: unexpected staging preflight failure');
    process.exitCode = 2;
  }
}
