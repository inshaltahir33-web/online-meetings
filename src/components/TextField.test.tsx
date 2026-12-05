import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TextField } from './TextField';

function Harness() {
  const [value, setValue] = useState('');
  return <TextField label="Meeting ID" value={value} onChange={setValue} />;
}

describe('TextField', () => {
  afterEach(() => vi.restoreAllMocks());

  it('pastes from the clipboard, then the button turns into Clear', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    vi.spyOn(navigator.clipboard, 'readText').mockResolvedValue('123 456 789');

    await user.click(screen.getByRole('button', { name: /paste/i }));
    expect(screen.getByLabelText('Meeting ID')).toHaveValue('123 456 789');

    await user.click(screen.getByRole('button', { name: /clear/i }));
    expect(screen.getByLabelText('Meeting ID')).toHaveValue('');
    expect(screen.getByRole('button', { name: /paste/i })).toBeInTheDocument();
  });

  it('shows Clear as soon as the user types', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(screen.getByLabelText('Meeting ID'), 'abc');
    expect(screen.getByRole('button', { name: /clear/i })).toBeInTheDocument();
  });

  it('leaves the field empty when the clipboard is unavailable', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    vi.spyOn(navigator.clipboard, 'readText').mockRejectedValue(new Error('denied'));
    await user.click(screen.getByRole('button', { name: /paste/i }));
    expect(screen.getByLabelText('Meeting ID')).toHaveValue('');
  });
});
