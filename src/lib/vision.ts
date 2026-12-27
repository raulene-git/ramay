import { kv } from '../store/storage';
import { EMBEDDED, WEB } from './platform';
import { RULES, SCHEMA, noteLine, readAnswer, type Found } from './photofood';

/**
 * Sends one photo and its comment to Claude.
 * - In the claude.ai preview it uses the viewer's own Claude account.
 * - Everywhere else it uses the API key saved on this phone (You > Photo food finder). The key is only ever sent to
 *   api.anthropic.com and is left out of backups.
 */
const MODEL = 'claude-sonnet-5-6', KEY = 'ramay.photokey';
export const hasKey = async () => EMBEDDED || !!(await kv.get(KEY));
export const looksLikeKey = (k: string) => /^sk-ant-[A-Za-z0-9_-]{20,200}$/.test(k.trim());
export const saveKey = (k: string) => kv.set(KEY, k.trim());
export const forgetKey = () => kv.del(KEY);

export class PhotoError extends Error {}
const say = (m: string) => new PhotoError(m);
const TROUBLE = "That didn't work. Try again in a moment.";

export async function findFood(jpegBase64: string, note: string, signal?: AbortSignal): Promise<Found[]> {
  try { return EMBEDDED ? await viaPreview(jpegBase64, note, signal) : await viaKey(jpegBase64, note, signal); }
  catch (e: any) { if (e instanceof PhotoError) throw e; throw say(e?.name === 'AbortError' ? 'That took too long. Check your signal and try again.' : e?.message === 'unreadable' ? "The answer couldn't be read. Try again." : 'Couldn\'t reach the food finder. Check your connection.'); }
}

async function viaPreview(b64: string, note: string, signal?: AbortSignal): Promise<Found[]> {
  const sample = await (globalThis as any).claude?.use?.('sample');
  if (!sample || !(await sample.limits())?.images) throw say("Photo reading isn't available in this view. Try opening the preview in the Claude app or on claude.ai.");
  const image = toBlob(b64);
  try { return readAnswer(await sample.json(`${RULES}\n\n${noteLine(note)}\n\nAnswer with JSON only, matching this schema:\n${JSON.stringify(SCHEMA)}`, { images: [image], signal, cache: false })); }
  catch (e: any) { if (e?.code === 'not_granted') throw say('Allow Ramay to use Claude to read photos, then try again.'); if (e?.code === 'rate_limited') throw say("You've reached your Claude limit for now. Try again later."); throw e; }
}
const toBlob = (b64: string) => new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/jpeg' });

async function viaKey(b64: string, note: string, signal?: AbortSignal): Promise<Found[]> {
  const key = await kv.get(KEY); if (!key) throw say('Set up the photo food finder on the You tab first.');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', signal, credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', ...(WEB ? { 'anthropic-dangerous-direct-browser-access': 'true' } : {}) },
    body: JSON.stringify({
      model: MODEL, max_tokens: 8000, system: RULES, output_config: { format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } }, { type: 'text', text: noteLine(note) }] }],
    }),
  });
  const j: any = await res.json().catch(() => null);
  if (!res.ok) {
    const why = String(j?.error?.message ?? '');
    if (res.status === 401 || res.status === 403) throw say("Your key wasn't accepted. Check it on the You tab.");
    if (/credit|billing/i.test(why)) throw say('Your Anthropic account is out of credit. Top it up, then try again.');
    if (res.status === 429 || res.status === 529) throw say('The food finder is busy. Try again in a minute.');
    throw say(TROUBLE);
  }
  const text = (j?.content ?? []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('');
  if (j?.stop_reason === 'refusal') throw say("It couldn't read that photo. Try another.");
  try { return readAnswer(JSON.parse(text)); } catch { throw new Error('unreadable'); }
}
