import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeMenu } from './codec';
import { createLinkWriter } from './linkWriter';
import { emptyMenu, type Menu } from './menu';

const menu = (title: string): Menu => ({ title, theme: 'speakeasy', sections: [{ drinks: [1] }] });

describe('link writer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('waits for a pause, then writes only the latest menu', async () => {
    const writes: string[] = [];
    const writer = createLinkWriter((h) => writes.push(h), 300);
    writer.update(menu('a'));
    writer.update(menu('ab'));
    await vi.advanceTimersByTimeAsync(299);
    expect(writes).toEqual([]);
    writer.update(menu('abc'));
    await vi.advanceTimersByTimeAsync(300);
    await writer.flush(); // nothing pending, so this just waits for the timed write to finish
    expect(writes).toHaveLength(1);
    expect((await decodeMenu(writes[0]!.slice(1)))?.title).toBe('abc');
  });

  it('writes immediately on flush', async () => {
    const writes: string[] = [];
    const writer = createLinkWriter((h) => writes.push(h), 300);
    writer.update(menu('now'));
    await writer.flush();
    expect(writes).toHaveLength(1);
    expect(writes[0]).toMatch(/^#1/);
    await vi.advanceTimersByTimeAsync(1000);
    expect(writes).toHaveLength(1); // the timer was cancelled
  });

  it('clears the link for an empty menu', async () => {
    const writes: string[] = [];
    const writer = createLinkWriter((h) => writes.push(h), 300);
    writer.update(emptyMenu());
    await writer.flush();
    expect(writes).toEqual(['']);
  });

  it('drops a pending write on cancel', async () => {
    const writes: string[] = [];
    const writer = createLinkWriter((h) => writes.push(h), 300);
    writer.update(menu('x'));
    writer.cancel();
    await vi.advanceTimersByTimeAsync(1000);
    await writer.flush();
    expect(writes).toEqual([]);
  });
});
