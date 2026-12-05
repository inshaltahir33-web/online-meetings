import { useState } from 'react';
import { Bell, CalendarX, Clock, ListChecks, Trash2 } from 'lucide-react';
import type { ThemePref } from '../../../core/theme';
import { Button, type ButtonVariant } from '../../components/Button';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { EmptyState } from '../../components/EmptyState';
import { IconButton } from '../../components/IconButton';
import { SegmentedControl } from '../../components/SegmentedControl';
import { Sheet } from '../../components/Sheet';
import { TextArea } from '../../components/TextArea';
import { TextField } from '../../components/TextField';
import { Toast } from '../../components/Toast';
import { useThemeStore } from '../../store/themeStore';

const themeOptions: { value: ThemePref; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

const joinOptions = [
  { value: 'id', label: 'Join with ID' },
  { value: 'url', label: 'Join with URL' },
] as const;

const variants: ButtonVariant[] = ['primary', 'gold', 'secondary', 'danger-soft'];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-ui-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function Gallery() {
  const pref = useThemeStore((s) => s.pref);
  const setPref = useThemeStore((s) => s.setPref);
  const [join, setJoin] = useState<(typeof joinOptions)[number]['value']>('id');
  const [meetingId, setMeetingId] = useState('');
  const [notes, setNotes] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [testResult, setTestResult] = useState('');

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-10 px-6 py-10">
      <header className="flex flex-col gap-4">
        <h1 className="text-title-screen">Component gallery</h1>
        <SegmentedControl
          aria-label="Theme"
          options={themeOptions}
          value={pref}
          onChange={(value) => void setPref(value)}
        />
      </header>

      <Section title="Button">
        {variants.map((variant) => (
          <div key={variant} className="flex flex-wrap items-center gap-3">
            <Button variant={variant}>{variant}</Button>
            <Button variant={variant} disabled>
              {variant} disabled
            </Button>
          </div>
        ))}
        <Button fullWidth>Full width</Button>
      </Section>

      <Section title="IconButton">
        <div className="flex gap-3">
          <IconButton aria-label="Reminders">
            <Bell size={20} />
          </IconButton>
          <IconButton aria-label="Delete" tone="plain">
            <Trash2 size={20} />
          </IconButton>
        </div>
      </Section>

      <Section title="Card and Chip">
        <div className="grid grid-cols-2 gap-4">
          <Card className="flex flex-col gap-3">
            <div className="flex gap-2">
              <Chip>14 Dec 2026</Chip>
              <Chip icon={<Clock size={14} />}>08:00 PM</Chip>
            </div>
            <h3 className="text-ui-lg font-semibold">Tata Bye Bye</h3>
            <p className="text-ui-sm text-secondary">Remind me there i am here</p>
            <Button fullWidth>Mark as completed</Button>
          </Card>
          <Card rainbow className="flex flex-col gap-3">
            <Chip tone="danger">In 19min</Chip>
            <h3 className="text-ui-lg font-semibold">Meet Smarter, Look Better</h3>
            <Button variant="gold" fullWidth>
              Upgrade to Pro
            </Button>
          </Card>
        </div>
      </Section>

      <Section title="SegmentedControl">
        <SegmentedControl
          aria-label="Join method"
          options={joinOptions}
          value={join}
          onChange={setJoin}
        />
      </Section>

      <Section title="TextField and TextArea">
        <TextField
          label="Meeting ID"
          placeholder="Enter meeting id..."
          value={meetingId}
          onChange={setMeetingId}
        />
        <TextArea
          label="Notes"
          placeholder="Add notes..."
          hint="Add a meeting link to the notes to join from the alert."
          value={notes}
          onChange={setNotes}
        />
      </Section>

      <Section title="Sheet">
        <div>
          <Button onClick={() => setSheetOpen(true)}>Open sheet</Button>
        </div>
        <Sheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title="Join Meeting"
          footer={
            <Button fullWidth disabled={!meetingId}>
              Join meeting
            </Button>
          }
        >
          <SegmentedControl
            aria-label="Join method"
            options={joinOptions}
            value={join}
            onChange={setJoin}
          />
          <TextField
            label="Meeting ID"
            placeholder="Enter meeting id..."
            value={meetingId}
            onChange={setMeetingId}
          />
        </Sheet>
      </Section>

      <Section title="EmptyState">
        <Card>
          <EmptyState
            icon={<ListChecks size={40} />}
            title="No tasks yet"
            text="Add a task and it will show up here."
            action={{ label: 'New Task', onClick: () => undefined }}
          />
        </Card>
        <Card>
          <EmptyState
            icon={<CalendarX size={40} />}
            title="No meetings"
            text="Nothing is scheduled for today."
          />
        </Card>
      </Section>

      <Section title="Test notification (dev only)">
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            onClick={() => {
              setTestResult('Sending...');
              window.api
                .sendTestNotification()
                .then((ok) =>
                  setTestResult(
                    ok ? 'Sent. Check the Windows toast.' : 'Notifications not supported.',
                  ),
                )
                .catch((error: unknown) => setTestResult(`Failed: ${String(error)}`));
            }}
          >
            Send test notification
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              window.api
                .sendTestReminderToast()
                .then((ok) =>
                  setTestResult(ok ? 'Reminder toast sent.' : 'Notifications not supported.'),
                )
                .catch((error: unknown) => setTestResult(`Failed: ${String(error)}`));
            }}
          >
            Test reminder toast
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              window.api
                .sendTestMinimalToast()
                .then((ok) =>
                  setTestResult(ok ? 'Minimal toast sent.' : 'Notifications not supported.'),
                )
                .catch((error: unknown) => setTestResult(`Failed: ${String(error)}`));
            }}
          >
            Test minimal toastXml
          </Button>
          {testResult && <span className="text-ui-sm text-secondary">{testResult}</span>}
        </div>
      </Section>

      <Section title="Toast">
        <div className="flex flex-wrap gap-3">
          <Toast message="Task completed" action={{ label: 'Undo', onClick: () => undefined }} />
          <Toast message="Link copied" />
        </div>
      </Section>
    </main>
  );
}
