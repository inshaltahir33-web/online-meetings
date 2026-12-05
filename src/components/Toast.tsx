interface ToastProps {
  message: string;
  action?: { label: string; onClick: () => void };
}

export function Toast({ message, action }: ToastProps) {
  return (
    <div
      role="status"
      className="inline-flex items-center gap-3 rounded-full bg-toast px-5 py-2.5 text-ui-base text-on-toast shadow-card"
    >
      <span>{message}</span>
      {action && (
        <>
          <span aria-hidden>·</span>
          <button type="button" onClick={action.onClick} className="font-medium text-primary">
            {action.label}
          </button>
        </>
      )}
    </div>
  );
}

/** Pins a toast to the bottom centre of the window. */
export function ToastViewport({ children }: { children: React.ReactNode }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center">
      <div className="pointer-events-auto">{children}</div>
    </div>
  );
}
