import { describe, expect, it } from 'vitest';
import {
  DEEP_LINK_PROTOCOL,
  findDeepLink,
  OPEN_URL,
  parseDeepLink,
  planActivation,
  reminderActionUrl,
} from './deepLink';

describe('parseDeepLink', () => {
  it('parses reminder actions', () => {
    for (const action of ['snooze', 'done', 'join'] as const) {
      expect(parseDeepLink(`onlinemeetings://reminder?id=abc&action=${action}`)).toEqual({
        kind: 'reminder',
        id: 'abc',
        action,
      });
    }
  });

  it('accepts the trailing slash Windows may add and decodes the id', () => {
    expect(parseDeepLink('onlinemeetings://reminder/?id=a%20b%26c&action=done')).toEqual({
      kind: 'reminder',
      id: 'a b&c',
      action: 'done',
    });
  });

  it('rejects unknown actions and a missing or empty id', () => {
    expect(parseDeepLink('onlinemeetings://reminder?id=abc&action=delete')).toBeNull();
    expect(parseDeepLink('onlinemeetings://reminder?id=abc')).toBeNull();
    expect(parseDeepLink('onlinemeetings://reminder?action=done')).toBeNull();
    expect(parseDeepLink('onlinemeetings://reminder?id=&action=done')).toBeNull();
  });

  it('parses join links with an http(s) url', () => {
    const url = 'https://meet.example.com/abc?x=1';
    expect(parseDeepLink(`onlinemeetings://join?url=${encodeURIComponent(url)}`)).toEqual({
      kind: 'join',
      url,
    });
  });

  it('rejects join links without a valid http(s) url', () => {
    expect(parseDeepLink('onlinemeetings://join')).toBeNull();
    expect(parseDeepLink('onlinemeetings://join?url=not%20a%20url')).toBeNull();
    expect(parseDeepLink('onlinemeetings://join?url=javascript%3Aalert(1)')).toBeNull();
  });

  it('rejects other protocols, unknown hosts, extra paths and garbage', () => {
    expect(parseDeepLink('https://reminder?id=abc&action=done')).toBeNull();
    expect(parseDeepLink('onlinemeetings://settings?id=abc&action=done')).toBeNull();
    expect(parseDeepLink('onlinemeetings://reminder/x?id=abc&action=done')).toBeNull();
    expect(parseDeepLink('not a url')).toBeNull();
    expect(parseDeepLink('')).toBeNull();
  });
});

describe('open link', () => {
  it('parses the toast body link', () => {
    expect(parseDeepLink(OPEN_URL)).toEqual({ kind: 'open' });
    expect(parseDeepLink('onlinemeetings://open/')).toEqual({ kind: 'open' });
  });
});

describe('findDeepLink', () => {
  it('finds the protocol argument among process args', () => {
    const link = 'onlinemeetings://reminder?id=1&action=done';
    expect(findDeepLink(['electron.exe', 'D:\\app', '--flag', link])).toBe(link);
    expect(findDeepLink(['app.exe', 'OnlineMeetings://join?url=x'])).toBe(
      'OnlineMeetings://join?url=x',
    );
  });

  it('returns null when there is none', () => {
    expect(findDeepLink(['app.exe', '--hidden'])).toBeNull();
  });
});

describe('reminderActionUrl', () => {
  it('builds a URL that parses back to the same action', () => {
    const url = reminderActionUrl('id with &', 'snooze');
    expect(url.startsWith(`${DEEP_LINK_PROTOCOL}://reminder?`)).toBe(true);
    expect(parseDeepLink(url)).toEqual({ kind: 'reminder', id: 'id with &', action: 'snooze' });
  });
});

describe('planActivation', () => {
  const exe = ['app.exe'];

  it('applies reminder actions silently, never showing the window', () => {
    for (const action of ['snooze', 'done', 'join'] as const) {
      expect(planActivation([...exe, `onlinemeetings://reminder?id=r1&action=${action}`])).toEqual({
        kind: 'reminder',
        id: 'r1',
        action,
        showWindow: false,
      });
    }
  });

  it('shows the window for a toast body click (open link)', () => {
    expect(planActivation([...exe, 'onlinemeetings://open'])).toEqual({
      kind: 'open',
      showWindow: true,
    });
  });

  it('shows the window for a plain launch with no deep link', () => {
    expect(planActivation([...exe, '--some-switch'])).toEqual({ kind: 'open', showWindow: true });
  });

  it('shows the window for a join link', () => {
    expect(planActivation([...exe, 'onlinemeetings://join?url=https%3A%2F%2Fx.test%2Fm'])).toEqual({
      kind: 'join',
      url: 'https://x.test/m',
      showWindow: true,
    });
  });

  it('ignores an invalid deep link without showing the window', () => {
    const raw = 'onlinemeetings://reminder?id=r1&action=explode';
    expect(planActivation([...exe, raw])).toEqual({ kind: 'ignore', raw, showWindow: false });
  });
});
