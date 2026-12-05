import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DatePicker } from './DatePicker';

function Harness({ initial = '2026-12-05' }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  const [valid, setValid] = useState(true);
  return (
    <div>
      <DatePicker label="Date" value={value} onChange={setValue} onValidChange={setValid} />
      <output data-testid="value">{value}</output>
      <output data-testid="valid">{String(valid)}</output>
      <button>Outside</button>
    </div>
  );
}

const value = () => screen.getByTestId('value').textContent;

describe('DatePicker', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 9, 12));
  });
  afterEach(() => vi.useRealTimers());

  it('shows dd/mm/yyyy and parses typed dates', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Harness />);
    const input = screen.getByLabelText('Date');
    expect(input).toHaveValue('05/12/2026');
    await user.clear(input);
    await user.type(input, '31/2/2026');
    expect(screen.getByTestId('valid')).toHaveTextContent('false');
    await user.clear(input);
    await user.type(input, '1/3/2027');
    expect(value()).toBe('2027-03-01');
    expect(screen.getByTestId('valid')).toHaveTextContent('true');
  });

  it('opens a Monday-first month with today marked, and allows past dates', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Pick date' }));
    expect(screen.getByRole('grid', { name: 'December 2026' })).toBeInTheDocument();
    // 1 Dec 2026 is a Tuesday: one blank before it, so the first header is Mo.
    expect(screen.getAllByText('Mo')).toHaveLength(1);
    expect(screen.getByRole('button', { name: '09/12/2026' })).toHaveAttribute(
      'aria-current',
      'date',
    );
    await user.click(screen.getByRole('button', { name: '02/12/2026' }));
    expect(value()).toBe('2026-12-02');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('navigates months and moves with arrow keys', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Harness initial="2026-12-31" />);
    await user.click(screen.getByRole('button', { name: 'Pick date' }));
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('grid', { name: 'January 2027' })).toBeInTheDocument();
    screen.getByRole('grid').focus();
    await user.keyboard('{ArrowRight}');
    expect(value()).toBe('2027-01-01');
    await user.keyboard('{ArrowDown}');
    expect(value()).toBe('2027-01-08');
  });

  it('closes on outside click and Esc', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Pick date' }));
    await user.click(screen.getByText('Outside'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Pick date' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
