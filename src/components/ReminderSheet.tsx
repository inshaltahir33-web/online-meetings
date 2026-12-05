import { useState } from 'react';
import {
  ALERT_OFFSETS,
  alertOffsetLabel,
  draftFromReminder,
  emptyDraft,
  REPEAT_LABELS,
  REPEATS,
  SNOOZE_OPTIONS,
  snoozeLabel,
  validateReminderDraft,
  type Reminder,
  type ReminderDraft,
  type ReminderInput,
  type Repeat,
} from '../../core/reminders';
import { Button } from './Button';
import { DatePicker } from './DatePicker';
import { SelectField } from './SelectField';
import { Sheet } from './Sheet';
import { TextArea } from './TextArea';
import { TextField } from './TextField';
import { TimePicker } from './TimePicker';

interface ReminderSheetProps {
  open: boolean;
  /** The reminder being edited, or null for a new one. Remount (key) to reset the fields. */
  reminder: Reminder | null;
  onClose: () => void;
  onSubmit: (input: ReminderInput) => Promise<void>;
}

const REPEAT_OPTIONS = REPEATS.map((value) => ({ value, label: REPEAT_LABELS[value] }));
const ALERT_OPTIONS = ALERT_OFFSETS.map((m) => ({ value: String(m), label: alertOffsetLabel(m) }));
const SNOOZE_SELECT = SNOOZE_OPTIONS.map((m) => ({ value: String(m), label: snoozeLabel(m) }));

/** New Reminder / Edit Reminder side sheet. */
export function ReminderSheet({ open, reminder, onClose, onSubmit }: ReminderSheetProps) {
  const [draft, setDraft] = useState<ReminderDraft>(() =>
    reminder ? draftFromReminder(reminder) : emptyDraft(new Date()),
  );
  const [dateValid, setDateValid] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<ReminderDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const canSubmit = draft.title.trim() !== '' && dateValid && !saving;

  async function submit() {
    const result = validateReminderDraft(draft, new Date());
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit(result.input);
      onClose();
    } catch {
      setError('Could not save the reminder. Try again.');
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={reminder ? 'Edit Reminder' : 'New Reminder'}
      footer={
        <div className="flex flex-col gap-2">
          {error && (
            <p role="alert" className="text-ui-sm text-danger">
              {error}
            </p>
          )}
          <Button fullWidth disabled={!canSubmit} onClick={() => void submit()}>
            {reminder ? 'Save Reminder' : 'Add Reminder'}
          </Button>
        </div>
      }
    >
      <TextField
        label="Reminder Title"
        value={draft.title}
        placeholder="Enter reminder title"
        onChange={(title) => set({ title })}
      />
      <div className="grid grid-cols-2 gap-3">
        <DatePicker
          label="Date"
          value={draft.date}
          onChange={(date) => set({ date })}
          onValidChange={setDateValid}
        />
        <TimePicker label="Time" value={draft.time} onChange={(time) => set({ time })} />
      </div>
      <SelectField<Repeat>
        label="Repeat"
        options={REPEAT_OPTIONS}
        value={draft.repeat}
        onChange={(repeat) => set({ repeat })}
      />
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          label="Alert Time"
          options={ALERT_OPTIONS}
          value={String(draft.alertOffsetMin)}
          onChange={(v) => set({ alertOffsetMin: Number(v) })}
        />
        <SelectField
          label="Snooze For"
          options={SNOOZE_SELECT}
          value={String(draft.snoozeMin)}
          onChange={(v) => set({ snoozeMin: Number(v) })}
        />
      </div>
      <TextArea
        label="Notes"
        value={draft.notes}
        placeholder="Enter note here..."
        hint="Add a meeting link to the notes to join from the alert."
        rows={5}
        onChange={(notes) => set({ notes })}
      />
    </Sheet>
  );
}
