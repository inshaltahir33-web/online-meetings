import { useEffect, useMemo, useState } from 'react';
import { CheckCircle, ListChecks, WarningCircle } from '@phosphor-icons/react';
import { groupTasks, type Task, type TaskInput } from '../../../core/tasks';
import { Button } from '../../components/Button';
import { ActionBar, CardGroup, CardSkeletonGrid } from '../../components/CardGroup';
import { EmptyState } from '../../components/EmptyState';
import { Screen } from '../../components/Screen';
import { SegmentedControl } from '../../components/SegmentedControl';
import { TaskCard } from '../../components/TaskCard';
import { TaskSheet } from '../../components/TaskSheet';
import { Toast, ToastViewport } from '../../components/Toast';
import { useTasksStore } from '../../store/tasksStore';

const TABS = [
  { value: 'all', label: 'All Task' },
  { value: 'completed', label: 'Completed' },
] as const;

type Tab = (typeof TABS)[number]['value'];

const TOAST_MS = 5000;

interface ToastState {
  id: number;
  message: string;
  undoTaskId?: string;
}

export function Todo() {
  const { status, tasks, load, create, update, complete, uncomplete, remove } = useTasksStore();
  const [tab, setTab] = useState<Tab>('all');
  const [sheet, setSheet] = useState<{ open: boolean; task: Task | null; key: number }>({
    open: false,
    task: null,
    key: 0,
  });
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const visible = useMemo(
    () =>
      groupTasks(
        tasks.filter((t) => t.completed === (tab === 'completed')),
        new Date(),
      ),
    [tasks, tab],
  );

  const showToast = (message: string, undoTaskId?: string) =>
    setToast((prev) => ({ id: (prev?.id ?? 0) + 1, message, undoTaskId }));

  function run(action: Promise<void>, success?: () => void) {
    action.then(success, () => showToast('Something went wrong. Try again.'));
  }

  const openSheet = (task: Task | null) => setSheet((s) => ({ open: true, task, key: s.key + 1 }));
  const closeSheet = () => setSheet((s) => ({ ...s, open: false }));
  const submit = (input: TaskInput) => (sheet.task ? update(sheet.task.id, input) : create(input));

  function toggle(task: Task) {
    if (task.completed) run(uncomplete(task.id));
    else run(complete(task.id), () => showToast('Task completed', task.id));
  }

  function undo(taskId: string) {
    setToast(null);
    run(uncomplete(taskId));
  }

  function undoAction(taskId: string | undefined) {
    return taskId ? { label: 'Undo', onClick: () => undo(taskId) } : undefined;
  }

  function body() {
    if (status === 'loading') return <CardSkeletonGrid label="Loading tasks" />;
    if (status === 'error') {
      return (
        <EmptyState
          illustration="circle"
          icon={<WarningCircle size={28} weight="fill" />}
          title="Couldn't load tasks"
          text="Something went wrong while reading your tasks."
          action={{ label: 'Try again', onClick: () => void load() }}
        />
      );
    }
    if (visible.length === 0) {
      return tab === 'all' ? (
        <EmptyState
          icon={<ListChecks size={18} weight="fill" />}
          title="No Tasks"
          text="You have no tasks yet. Create one to get started."
          action={{ label: 'New Task', onClick: () => openSheet(null) }}
        />
      ) : (
        <EmptyState
          icon={<CheckCircle size={18} weight="fill" />}
          title="No Completed Tasks"
          text="Tasks you mark as completed will show up here."
        />
      );
    }
    return (
      <>
        <ActionBar>
          <Button className="min-w-[132px]" onClick={() => openSheet(null)}>
            New Task
          </Button>
        </ActionBar>
        {visible.map((group) => (
          <CardGroup key={group.label} label={group.label}>
            {group.tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onToggleComplete={() => toggle(task)}
                onEdit={() => openSheet(task)}
                onDelete={() => run(remove(task.id))}
              />
            ))}
          </CardGroup>
        ))}
      </>
    );
  }

  return (
    <Screen>
      <SegmentedControl aria-label="Task filter" options={TABS} value={tab} onChange={setTab} />
      {body()}
      <TaskSheet
        key={sheet.key}
        open={sheet.open}
        task={sheet.task}
        onClose={closeSheet}
        onSubmit={submit}
      />
      {toast && (
        <ToastViewport>
          <Toast key={toast.id} message={toast.message} action={undoAction(toast.undoTaskId)} />
        </ToastViewport>
      )}
    </Screen>
  );
}
