import { describe, expect, it } from 'vitest';
import { actionForIndex, buildReminderToastXml } from './reminderToast';

describe('reminder toast', () => {
  it('has Snooze and Done buttons using the snooze length', () => {
    const xml = buildReminderToastXml({ title: 'T', body: 'b', snoozeMin: 15, joinUrl: null });
    expect(xml).toContain('content="Snooze 15 min" arguments="action=0"');
    expect(xml).toContain('content="Done" arguments="action=1"');
    expect(xml).not.toContain('Join');
  });

  it('adds Join first when there is a meeting link', () => {
    const xml = buildReminderToastXml({ title: 'T', body: '', snoozeMin: 5, joinUrl: 'https://x' });
    expect(xml).toContain('content="Join" arguments="action=0"');
    expect(xml).toContain('content="Snooze 5 min" arguments="action=1"');
    expect(xml).toContain('content="Done" arguments="action=2"');
  });

  it('escapes XML in title and notes', () => {
    const xml = buildReminderToastXml({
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
