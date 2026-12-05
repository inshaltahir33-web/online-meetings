import { describe, expect, it } from 'vitest';
import { actionForIndex, buildReminderToastXml } from './reminderToast';

const arg = (action: string, id = 'r1') =>
  `arguments="onlinemeetings://reminder?id=${id}&amp;action=${action}" activationType="protocol"`;

describe('reminder toast', () => {
  it('is a normal toast, not a sticky reminder', () => {
    const xml = buildReminderToastXml({
      id: 'r1',
      title: 'T',
      body: 'b',
      snoozeMin: 15,
      joinUrl: null,
    });
    expect(xml).not.toContain('scenario');
    expect(xml.startsWith('<toast launch="onlinemeetings://open" activationType="protocol">')).toBe(
      true,
    );
  });

  it('has Snooze and Done buttons using the snooze length, activated by protocol', () => {
    const xml = buildReminderToastXml({
      id: 'r1',
      title: 'T',
      body: 'b',
      snoozeMin: 15,
      joinUrl: null,
    });
    expect(xml).toContain(`content="Snooze 15 min" ${arg('snooze')}`);
    expect(xml).toContain(`content="Done" ${arg('done')}`);
    expect(xml).not.toContain('Join');
  });

  it('adds Join first when there is a meeting link', () => {
    const xml = buildReminderToastXml({
      id: 'r1',
      title: 'T',
      body: '',
      snoozeMin: 5,
      joinUrl: 'https://x',
    });
    expect(xml.indexOf('content="Join"')).toBeLessThan(xml.indexOf('content="Snooze 5 min"'));
    expect(xml).toContain(`content="Join" ${arg('join')}`);
  });

  it('encodes the reminder id in the button URL', () => {
    const xml = buildReminderToastXml({
      id: 'a b',
      title: 'T',
      body: '',
      snoozeMin: 5,
      joinUrl: null,
    });
    expect(xml).toContain(arg('done', 'a+b'));
  });

  it('escapes XML in title and notes', () => {
    const xml = buildReminderToastXml({
      id: 'r1',
      title: 'A & <B>',
      body: '"q" it\'s',
      snoozeMin: 5,
      joinUrl: null,
    });
    expect(xml).toContain('<text>A &amp; &lt;B&gt;</text>');
    expect(xml).toContain('<text>&quot;q&quot; it&apos;s</text>');
  });

  it('maps button indexes back to actions', () => {
    expect(actionForIndex(0, null)).toBe('snooze');
    expect(actionForIndex(1, null)).toBe('done');
    expect(actionForIndex(0, 'https://x')).toBe('join');
    expect(actionForIndex(5, null)).toBeNull();
  });
});
