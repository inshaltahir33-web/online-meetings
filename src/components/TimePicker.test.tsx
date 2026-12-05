import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TimePicker } from './TimePicker';

function Harness({ initial = '22:00', onEsc = vi.fn() }: { initial?: string; onEsc?: () => void }) {
  const [value, setValue] = useState(initial);
  return (
    <div onKeyDown={(e) => e.key === 'Escape' && onEsc()}>
      <TimePicker label="Time" value={value} onChange={setValue} />
      <output data-testid="value">{value}</output>
      <button>Outside</button>
    </div>
  );
}

const value = () => screen.getByTestId('value').textContent;

describe('TimePicker', () => {
  it('shows the time as 12h text', () => {
    render(<Harness />);
    expect(screen.getByLabelText('Time')).toHaveValue('10:00 PM');
  });

  it('accepts typed times and reverts invalid text', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByLabelText('Time');
    await user.clear(input);
    await user.type(input, '7:05 am{Enter}');
    expect(value()).toBe('07:05');
    await user.clear(input);
    await user.type(input, 'nope');
    await user.tab();
    expect(input).toHaveValue('7:05 AM');
  });

  it('changes the value with arrow keys (Shift = hour)', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    screen.getByLabelText('Time').focus();
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(value()).toBe('22:02');
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(value()).toBe('21:02');
  });

  it('picks hour, minute and AM/PM in the popover', async () => {
    const user = userEvent.setup();
    render(<Harness initial="10:00" />);
    await user.click(screen.getByRole('button', { name: 'Pick time' }));
    const hours = screen.getByRole('listbox', { name: 'Hour' });
    await user.click(within(hours, '03'));
    await user.click(within(screen.getByRole('listbox', { name: 'Minute' }), '45'));
    await user.click(within(screen.getByRole('listbox', { name: 'AM or PM' }), 'PM'));
    expect(value()).toBe('15:45');
  });

  it('steps a popover column with arrow keys', async () => {
    const user = userEvent.setup();
    render(<Harness initial="10:00" />);
    await user.click(screen.getByRole('button', { name: 'Pick time' }));
    screen.getByRole('listbox', { name: 'Hour' }).focus();
    await user.keyboard('{ArrowDown}');
    expect(value()).toBe('11:00');
  });

  it('closes on outside click and on Esc without the Esc reaching parents', async () => {
    const user = userEvent.setup();
    const onEsc = vi.fn();
    render(<Harness onEsc={onEsc} />);
    await user.click(screen.getByRole('button', { name: 'Pick time' }));
    await user.click(screen.getByText('Outside'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Pick time' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onEsc).not.toHaveBeenCalled();
  });
});

function within(list: HTMLElement, name: string): HTMLElement {
  const option = Array.from(list.querySelectorAll<HTMLElement>('[role="option"]')).find(
    (o) => o.textContent === name,
  );
  if (!option) throw new Error(`No option ${name}`);
  return option;
}
