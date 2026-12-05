import { OPEN_URL, reminderActionUrl, type ReminderAction } from '../../core/deepLink';

export type ReminderToastAction = ReminderAction;

export interface ReminderToastInput {
  /** Reminder id, carried in each button's protocol URL. */
  id: string;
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
 * Toast XML for Windows: a normal toast (no scenario) that goes to Action Center. Buttons use
 * protocol activation (onlinemeetings://reminder?id=…&action=…), because Electron does not reliably
 * emit 'action' for toastXml buttons. The body launches onlinemeetings://open, which shows the
 * window even if the app was restarted since the toast was shown.
 */
export function buildReminderToastXml(input: ReminderToastInput): string {
  const buttons = toastActions(input.joinUrl)
    .map(
      (action) =>
        `<action content="${escapeXml(label(action, input.snoozeMin))}" ` +
        `arguments="${escapeXml(reminderActionUrl(input.id, action))}" activationType="protocol"/>`,
    )
    .join('');
  const body = input.body ? `<text>${escapeXml(input.body)}</text>` : '';
  return (
    `<toast launch="${OPEN_URL}" activationType="protocol"><visual><binding template="ToastGeneric">` +
    `<text>${escapeXml(input.title)}</text>${body}</binding></visual>` +
    `<actions>${buttons}</actions></toast>`
  );
}
