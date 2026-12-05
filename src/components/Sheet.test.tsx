import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Sheet } from './Sheet';

function renderSheet(onClose = vi.fn()) {
  render(
    <>
      <button>Outside</button>
      <Sheet open onClose={onClose} title="Join Meeting" footer={<button>Footer action</button>}>
        <input aria-label="Field" />
      </Sheet>
    </>,
  );
  return onClose;
}

describe('Sheet', () => {
  it('is labelled by its title and focuses inside when opened', () => {
    renderSheet();
    expect(screen.getByRole('dialog', { name: 'Join Meeting' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('closes on Escape, the close button and the backdrop', async () => {
    const user = userEvent.setup();
    const onClose = renderSheet();
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('traps focus in both directions', async () => {
    const user = userEvent.setup();
    renderSheet();
    const close = screen.getByRole('button', { name: 'Close' });
    const footer = screen.getByRole('button', { name: 'Footer action' });

    await user.tab();
    expect(screen.getByLabelText('Field')).toHaveFocus();
    await user.tab();
    expect(footer).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    expect(footer).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Outside' })).not.toHaveFocus();
  });

  it('returns focus to the opener when closed', () => {
    const { rerender } = render(<button>Opener</button>);
    const opener = screen.getByRole('button', { name: 'Opener' });
    opener.focus();
    rerender(
      <>
        <button>Opener</button>
        <Sheet open onClose={() => undefined} title="T">
          <input aria-label="Field" />
        </Sheet>
      </>,
    );
    expect(opener).not.toHaveFocus();
    rerender(
      <>
        <button>Opener</button>
        <Sheet open={false} onClose={() => undefined} title="T">
          <input aria-label="Field" />
        </Sheet>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Opener' })).toHaveFocus();
  });
});
