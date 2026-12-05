import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SegmentedControl } from './SegmentedControl';

const options = [
  { value: 'a', label: 'One' },
  { value: 'b', label: 'Two' },
  { value: 'c', label: 'Three' },
] as const;

function Harness() {
  const [value, setValue] = useState<'a' | 'b' | 'c'>('a');
  return <SegmentedControl aria-label="Test" options={options} value={value} onChange={setValue} />;
}

describe('SegmentedControl', () => {
  it('moves selection and focus with the arrow keys, wrapping at the ends', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    screen.getByRole('radio', { name: 'One' }).focus();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Two' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Two' })).toHaveFocus();

    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'One' })).toBeChecked();

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Three' })).toBeChecked();
  });

  it('supports Home and End', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    screen.getByRole('radio', { name: 'One' }).focus();
    await user.keyboard('{End}');
    expect(screen.getByRole('radio', { name: 'Three' })).toBeChecked();
    await user.keyboard('{Home}');
    expect(screen.getByRole('radio', { name: 'One' })).toBeChecked();
  });

  it('only the selected option is in the tab order', () => {
    render(<Harness />);
    expect(screen.getByRole('radio', { name: 'One' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('radio', { name: 'Two' })).toHaveAttribute('tabindex', '-1');
  });
});
