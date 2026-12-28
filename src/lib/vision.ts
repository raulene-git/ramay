import { Platform } from 'react-native';
import { kv } from '../store/storage';
import { RULES, SCHEMA, noteLine, readAnswer, type Found } from './photofood';

/**
 * Food photos are read by the person's own Claude account, which only works in the copy of Ramay that runs inside Claude.
 * There are no keys and nothing to pay. The home screen app opens that copy, and the result comes back as a short code
 * that is copied there and pasted here.
 */
export const CLAUDE_COPY = 'https://claude.ai/artifact/77TmzeK1W3PjBVzS2zELg9';
void kv.del('ramay.photokey');                                               // an earlier version could store a paid key here

export class PhotoError extends Error {}
const say = (m: string) => new PhotoError(m);

export async function findFood(b64: string, note: string, signal?: AbortSignal): Promise<Found[]> {
  try {
    const sample = await (globalThis as any).claude?.use?.('sample');
    if (!sample || !(await sample.limits())?.images) throw say("Photo reading isn't available in this view. Open Ramay in the Claude app or on claude.ai.");
    const image = new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/jpeg' });
    return readAnswer(await sample.json(`${RULES}\n\n${noteLine(note)}\n\nAnswer with JSON only, matching this schema:\n${JSON.stringify(SCHEMA)}`, { images: [image], signal, cache: false }));
  } catch (e: any) {
    if (e instanceof PhotoError) throw e;
    if (e?.code === 'not_granted') throw say('Allow Ramay to use Claude to read photos, then try again.');
    if (e?.code === 'rate_limited') throw say("You've reached your Claude limit for now. Try again later.");
    throw say(e?.name === 'AbortError' ? 'That took too long. Check your signal and try again.' : e?.message === 'unreadable' ? "The answer couldn't be read. Try again." : "That didn't work. Check your connection and try again.");
  }
}

/** One question to Claude, using the person's own account. Only works in the copy inside Claude. */
export async function askClaude(prompt: string, signal?: AbortSignal): Promise<string> {
  try {
    const sample = await (globalThis as any).claude?.use?.('sample'); if (!sample) throw say("Claude can't be reached from this view. Open Ramay in the Claude app or on claude.ai.");
    const { text } = await sample(prompt, { signal, cache: false }); return String(text).trim().slice(0, 4000) || 'Claude had no answer. Try asking another way.';
  } catch (e: any) {
    if (e instanceof PhotoError) throw e;
    throw say(e?.code === 'not_granted' ? 'Allow Ramay to use Claude, then ask again.' : e?.code === 'rate_limited' ? "You've reached your Claude limit for now. Try again later." : "That didn't work. Check your connection and try again.");
  }
}
/** True when it reached the clipboard. */
export async function copyText(t: string): Promise<boolean> {
  if (Platform.OS !== 'web') return false;
  const w = globalThis as any; try { await w.navigator.clipboard.writeText(t); return true; } catch { /* blocked inside some apps: use the older way */ }
  try { const a = w.document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; w.document.body.append(a); a.focus(); a.select(); a.setSelectionRange(0, t.length); const ok = w.document.execCommand('copy'); a.remove(); return ok; } catch { return false; }
}
export async function pasteText(): Promise<string | null> { try { return await (globalThis as any).navigator.clipboard.readText(); } catch { return null; } }
