import { useState } from 'react';
import {
  draftFromTask,
  nextFullHour,
  validateDraft,
  type Task,
  type TaskDraft,
  type TaskInput,
} from '../../core/tasks';
import { Button } from './Button';
import { DatePicker } from './DatePicker';
import { Sheet } from './Sheet';
import { TimePicker } from './TimePicker';
import { TextArea } from './TextArea';
import { TextField } from './TextField';

interface TaskSheetProps {
  open: boolean;
  /** The task being edited, or null for a new one. Remount (key) to reset the fields. */
  task: Task | null;
  onClose: () => void;
  onSubmit: (input: TaskInput) => Promise<void>;
}

function initialDraft(task: Task | null): TaskDraft {
  if (task) return draftFromTask(task);
  return { title: '', date: '', time: nextFullHour(new Date()), notes: '' };
}

/** New Task / Edit Task side sheet. */
export function TaskSheet({ open, task, onClose, onSubmit }: TaskSheetProps) {
  const [draft, setDraft] = useState(() => initialDraft(task));
  const [dateValid, setDateValid] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<TaskDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const canSubmit = draft.title.trim() !== '' && dateValid && !saving;

  async function submit() {
    const result = validateDraft(draft, new Date());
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
      setError('Could not save the task. Try again.');
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={task ? 'Edit Task' : 'New Task'}
      footer={
        <div className="flex flex-col gap-2">
          {error && (
            <p role="alert" className="text-ui-sm text-danger">
              {error}
            </p>
          )}
          <Button fullWidth disabled={!canSubmit} onClick={() => void submit()}>
            {task ? 'Save Task' : 'Add Task'}
          </Button>
        </div>
      }
    >
      <TextField
        label="Title"
        value={draft.title}
        placeholder="Enter task title"
        onChange={(title) => set({ title })}
      />
      <DatePicker
        label="Add Date"
        value={draft.date}
        onChange={(date) => set({ date })}
        onValidChange={setDateValid}
      />
      <TimePicker label="Add Time" value={draft.time} onChange={(time) => set({ time })} />
      <TextArea
        label="Notes"
        value={draft.notes}
        placeholder="Enter note here..."
        rows={6}
        onChange={(notes) => set({ notes })}
      />
    </Sheet>
  );
}
