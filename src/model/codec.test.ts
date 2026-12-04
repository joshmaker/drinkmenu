import { describe, expect, it } from 'vitest';
import { decodeMenu, encodeMenu } from './codec';
import type { Menu } from './menu';

const FULL: Menu = {
  title: 'The Velvet Room',
  subtitle: 'Cocktails & Conversation 🍸',
  theme: 'tropical',
  sections: [{ drinks: [412, 87, 233] }, { name: 'Stirred', drinks: [501, 34] }, { name: 'Ünïcödé', drinks: [] }],
};
const MINIMAL: Menu = { theme: 'speakeasy', sections: [{ drinks: [] }] };

/**
 * Links produced by released versions of the format. NEVER change or delete these:
 * people have shared links like them, and they must keep opening the same menu.
 * When a new format version ships, add its own fixtures alongside.
 */
const GOLDEN: [string, string, Menu][] = [
  ['v1 full', '1i1YKyUhVCEvNKUstUQjKz89V0lFyzk_OLknMzClWUFNwzs8rSy0qTizJzM9T-DC_dwdQvqRISSfaxNBIx8Jcx8jYOFYnWim4JLOoKDVFScfUwFDH2AQkdHhO3uH1yYe3pRxeqRQbCwA', FULL],
  ['v1 minimal', '1i1ZS0gGh4gIlnejYWAA', MINIMAL],
];

describe('menu codec', () => {
  it.each(GOLDEN)('decodes released link: %s', async (_, encoded, expected) => {
    expect(await decodeMenu(encoded)).toEqual(expected);
  });

  it.each([
    ['full', FULL],
    ['minimal', MINIMAL],
    ['only a named section', { theme: 'speakeasy', sections: [{ name: 'Tiki', drinks: [5] }] }],
    ['named first section', { theme: 'speakeasy', sections: [{ name: 'Stirred', drinks: [1, 2] }, { name: 'Shaken', drinks: [3] }] }],
    ['named first section, no drinks', { theme: 'speakeasy', sections: [{ name: 'Soon', drinks: [] }] }],
    ['unnamed sections after the first', { theme: 'speakeasy', sections: [{ drinks: [1] }, { name: '', drinks: [2] }] }],
    ['light theme', { theme: 'speakeasy-light', sections: [{ drinks: [3] }] }],
    ['kitsch theme', { theme: 'kitsch', sections: [{ drinks: [3] }] }],
    ['awkward text', { title: '"quotes", [brackets] & #hash?', subtitle: 'line\nbreak', theme: 'tropical', sections: [{ drinks: [1] }] }],
  ] as [string, Menu][])('round-trips: %s', async (_, menu) => {
    const encoded = await encodeMenu(menu);
    expect(encoded).toMatch(/^1[A-Za-z0-9_-]+$/); // safe in a URL without escaping
    expect(await decodeMenu(encoded)).toEqual(menu);
  });

  it('keeps a typical menu short', async () => {
    const menu: Menu = {
      title: 'The Velvet Room',
      subtitle: 'Cocktails & Conversation',
      theme: 'speakeasy',
      sections: [
        { drinks: [412, 87, 233] },
        { name: 'Stirred & Spirit-Forward', drinks: [501, 34, 612, 118, 77] },
        { name: 'Sours & Shaken', drinks: [12, 699, 245, 300, 151] },
        { name: 'Tiki Corner', drinks: [5, 640, 721] },
      ],
    };
    expect((await encodeMenu(menu)).length).toBeLessThan(220);
  });

  describe('rejects malformed links without throwing', () => {
    it.each([
      ['empty', ''],
      ['unknown version', '9abc'],
      ['not base64url', '1abc+/='],
      ['not deflate data', '1aGVsbG8'],
    ])('%s', async (_, encoded) => {
      expect(await decodeMenu(encoded)).toBeNull();
    });

    it.each([
      ['not an array', { title: 'x' }],
      ['too short', ['a', 'b', 'sp']],
      ['title not a string', [1, '', 'sp', []]],
      ['default section not a list', ['', '', 'sp', 5]],
      ['named section without a name', ['', '', 'sp', [], [1, 2]]],
    ])('payload %s', async (_, payload) => {
      expect(await decodeMenu(await rawV1(payload))).toBeNull();
    });

    it('refuses to inflate oversized data', async () => {
      expect(await decodeMenu(await rawV1(['x'.repeat(100_000), '', 'sp', []]))).toBeNull();
    });
  });

  it('drops an empty leading section when other sections follow', async () => {
    const menu = await decodeMenu(await rawV1(['', '', 'sp', [], ['Tiki', 5]]));
    expect(menu).toEqual({ theme: 'speakeasy', sections: [{ name: 'Tiki', drinks: [5] }] });
  });

  it('tolerates things a newer app version might write', async () => {
    const menu = await decodeMenu(await rawV1(['', '', 'zz', [1, { custom: 'drink' }, 'x', -3, 2.5, 7]]));
    expect(menu).toEqual({ theme: 'speakeasy', sections: [{ drinks: [1, 7] }] });
  });
});

/** Builds a v1 link from an arbitrary payload, to test the decoder's input checks. */
async function rawV1(payload: unknown): Promise<string> {
  const stream = new Blob([JSON.stringify(payload)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  return '1' + btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
