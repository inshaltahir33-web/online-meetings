export type ReminderToastAction = 'snooze' | 'done' | 'join';

export interface ReminderToastInput {
  title: string;
  body: string;
  snoozeMin: number;
  /** Adds a Join button when set. */
  joinUrl: string | null;
}

/** Button order in the toast; an activation's index maps back to an action through this list. */
export function toastActions(joinUrl: string | null): ReminderToastAction[] {
  return joinUrl ? ['join', 'snooze', 'done'] : ['snooze', 'done'];
}

export function actionForIndex(index: number, joinUrl: string | null): ReminderToastAction | null {
  return toastActions(joinUrl)[index] ?? null;
}

const escapeXml = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const label = (action: ReminderToastAction, snoozeMin: number) =>
  action === 'join' ? 'Join' : action === 'done' ? 'Done' : `Snooze ${snoozeMin} min`;

/**
 * Toast XML for Windows. Buttons carry `action=<index>` so Electron reports which one was pressed.
 * Reminders stay on screen until dismissed (scenario="reminder").
 */
export function buildReminderToastXml(input: ReminderToastInput): string {
  const buttons = toastActions(input.joinUrl)
    .map(
      (action, index) =>
        `<action content="${escapeXml(label(action, input.snoozeMin))}" arguments="action=${index}" activationType="foreground"/>`,
    )
    .join('');
  const body = input.body ? `<text>${escapeXml(input.body)}</text>` : '';
  return (
    `<toast scenario="reminder"><visual><binding template="ToastGeneric">` +
    `<text>${escapeXml(input.title)}</text>${body}</binding></visual>` +
    `<actions>${buttons}</actions></toast>`
  );
}
