import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MonthCalendar } from './MonthCalendar';

function renderCalendar(year: number, month: number) {
  const handlers = { onPrev: vi.fn(), onNext: vi.fn(), onToday: vi.fn() };
  render(<MonthCalendar year={year} month={month} today={new Date(2026, 11, 1)} {...handlers} />);
  return handlers;
}

describe('MonthCalendar', () => {
  it('marks today and disables the Today button in the current month', () => {
    renderCalendar(2026, 11);
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument();
    const today = screen.getByText('Today', { selector: 'span' }).closest('[aria-current]');
    expect(today).toHaveAttribute('aria-current', 'date');
    expect(today).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: 'Today' })).toBeDisabled();
  });

  it('has no today marker in other months and wires the arrows', async () => {
    const user = userEvent.setup();
    const { onPrev, onNext, onToday } = renderCalendar(2027, 0);
    expect(screen.queryByText('Today', { selector: 'span' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    await user.click(screen.getByRole('button', { name: 'Today' }));
    expect(onPrev).toHaveBeenCalledOnce();
    expect(onNext).toHaveBeenCalledOnce();
    expect(onToday).toHaveBeenCalledOnce();
  });
});
