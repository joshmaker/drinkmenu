/**
 * Turns a Menu into the URL hash and back.
 *
 * Wire format, version 1:
 *
 *   "1" + base64url(deflate-raw(JSON.stringify(payload)))
 *
 *   payload = [title, subtitle, themeCode, [leadingIds...], [name, ...ids], [name, ...ids], ...]
 *
 * - Missing title/subtitle are "".
 * - The first list holds the drinks of a first section without a heading. When the first
 *   section has a heading, that list is empty and every section is written as [name, ...ids].
 *   On decode an empty leading list is dropped when other sections follow (it would show
 *   nothing anyway), so both shapes come back as the same menu.
 * - Themes are stored as permanent short codes (THEME_CODES), never as list positions.
 * - The leading character is the format version. Shared links live forever, so a decoder
 *   for every version ever released must stay in DECODERS, with golden tests in codec.test.ts.
 *
 * Decoding treats the hash as untrusted input: anything malformed returns null instead of throwing.
 */
import { DEFAULT_THEME, type DrinkId, type Menu, type Section, type ThemeId } from './menu';

/** Permanent wire codes. Add new themes here; never change or reuse a code. */
const THEME_CODES: Record<ThemeId, string> = {
  speakeasy: 'sp',
  'speakeasy-light': 'sl',
  tropical: 'tr',
  kitsch: 'ki',
};
const THEME_BY_CODE = new Map(Object.entries(THEME_CODES).map(([id, code]) => [code, id as ThemeId]));

/** Refuse to inflate more than this, so a crafted link can't exhaust memory. */
const MAX_DECODED_BYTES = 64 * 1024;

const CURRENT_VERSION = '1';

export async function encodeMenu(menu: Menu): Promise<string> {
  const [first, ...rest] = menu.sections;
  const leading = first.name?.trim() ? [] : first.drinks;
  const named = first.name?.trim() ? menu.sections : rest;
  const payload = [
    menu.title ?? '',
    menu.subtitle ?? '',
    THEME_CODES[menu.theme],
    leading,
    ...named.map((s) => [s.name ?? '', ...s.drinks]),
  ];
  const bytes = await deflate(new TextEncoder().encode(JSON.stringify(payload)));
  return CURRENT_VERSION + toBase64Url(bytes);
}

export async function decodeMenu(encoded: string): Promise<Menu | null> {
  const decoder = DECODERS[encoded.charAt(0)];
  if (!decoder) return null;
  try {
    return await decoder(encoded.slice(1));
  } catch {
    return null;
  }
}

const DECODERS: Record<string, (body: string) => Promise<Menu | null>> = {
  '1': decodeV1,
};

async function decodeV1(body: string): Promise<Menu | null> {
  const json = new TextDecoder().decode(await inflate(fromBase64Url(body)));
  const payload: unknown = JSON.parse(json);
  if (!Array.isArray(payload) || payload.length < 4) return null;

  const [title, subtitle, themeCode, leading, ...named] = payload as unknown[];
  if (typeof title !== 'string' || typeof subtitle !== 'string') return null;
  if (!Array.isArray(leading)) return null;

  const sections: Section[] = [];
  const leadingIds = drinkIds(leading);
  if (leadingIds.length || named.length === 0) sections.push({ drinks: leadingIds });
  for (const entry of named) {
    if (!Array.isArray(entry) || typeof entry[0] !== 'string') return null;
    sections.push({ name: entry[0], drinks: drinkIds(entry.slice(1)) });
  }

  const menu: Menu = {
    // An unknown code most likely comes from a newer version of the app; fall back rather than fail.
    theme: (typeof themeCode === 'string' && THEME_BY_CODE.get(themeCode)) || DEFAULT_THEME,
    sections: sections as [Section, ...Section[]],
  };
  if (title) menu.title = title;
  if (subtitle) menu.subtitle = subtitle;
  return menu;
}

/**
 * Keeps only valid drink ids. Anything else is skipped rather than rejected, so links made
 * by a later version with new kinds of menu items (e.g. custom drinks) still mostly work.
 */
function drinkIds(items: unknown[]): DrinkId[] {
  return items.filter((x): x is DrinkId => Number.isSafeInteger(x) && (x as number) > 0);
}

// ---------------------------------------------------------------- bytes

async function deflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function inflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_DECODED_BYTES) {
      await reader.cancel();
      throw new Error('menu data too large');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('not base64url');
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}
