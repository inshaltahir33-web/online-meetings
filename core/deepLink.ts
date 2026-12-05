/**
 * Deep links: onlinemeetings://reminder?id=<id>&action=<action> (toast buttons),
 * onlinemeetings://open (toast body) and onlinemeetings://join?url=<url>.
 */
export const DEEP_LINK_PROTOCOL = 'onlinemeetings';
export const OPEN_URL = `${DEEP_LINK_PROTOCOL}://open`;

export const REMINDER_ACTIONS = ['snooze', 'done', 'join'] as const;
export type ReminderAction = (typeof REMINDER_ACTIONS)[number];

export type DeepLink =
  | { kind: 'open' }
  | { kind: 'reminder'; id: string; action: ReminderAction }
  | { kind: 'join'; url: string };

const isReminderAction = (value: string | null): value is ReminderAction =>
  REMINDER_ACTIONS.some((action) => action === value);

function parseHttpUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const { protocol } = new URL(value);
    return protocol === 'https:' || protocol === 'http:' ? value : null;
  } catch {
    return null;
  }
}

export function parseDeepLink(raw: string): DeepLink | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== `${DEEP_LINK_PROTOCOL}:`) return null;
  // Windows may hand the link over with a trailing slash after the host.
  if (url.pathname !== '' && url.pathname !== '/') return null;
  const params = url.searchParams;
  if (url.hostname === 'reminder') {
    const id = params.get('id');
    const action = params.get('action');
    return id && isReminderAction(action) ? { kind: 'reminder', id, action } : null;
  }
  if (url.hostname === 'open') return { kind: 'open' };
  if (url.hostname === 'join') {
    const target = parseHttpUrl(params.get('url'));
    return target ? { kind: 'join', url: target } : null;
  }
  return null;
}

/** The deep link among process arguments (startup argv or a second instance's argv), if any. */
export function findDeepLink(argv: readonly string[]): string | null {
  const prefix = `${DEEP_LINK_PROTOCOL}://`;
  return argv.find((arg) => arg.toLowerCase().startsWith(prefix)) ?? null;
}

export function reminderActionUrl(id: string, action: ReminderAction): string {
  const params = new URLSearchParams({ id, action });
  return `${DEEP_LINK_PROTOCOL}://reminder?${params.toString()}`;
}

/**
 * What a launch or second-instance activation should do. Reminder actions (toast buttons) are
 * applied silently; only a plain launch, the toast body (open) or a join link shows the window.
 */
export type ActivationPlan =
  | { kind: 'reminder'; id: string; action: ReminderAction; showWindow: false }
  | { kind: 'open'; showWindow: true }
  | { kind: 'join'; url: string; showWindow: true }
  | { kind: 'ignore'; raw: string; showWindow: false };

export function planActivation(argv: readonly string[]): ActivationPlan {
  const raw = findDeepLink(argv);
  if (raw === null) return { kind: 'open', showWindow: true };
  const link = parseDeepLink(raw);
  if (link === null) return { kind: 'ignore', raw, showWindow: false };
  if (link.kind === 'reminder') return { ...link, showWindow: false };
  return { ...link, showWindow: true };
}
