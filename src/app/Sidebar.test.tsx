import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { useEntitlementStore } from '../store/entitlementStore';
import { Sidebar } from './Sidebar';

function renderSidebar(path = '/join') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Sidebar />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.matchMedia = vi
    .fn()
    .mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
  useEntitlementStore.setState({ isPro: false });
});
afterEach(() => useEntitlementStore.setState({ isPro: false }));

describe('Sidebar', () => {
  it('marks only the current route as active', () => {
    renderSidebar('/todo');
    expect(screen.getByRole('link', { name: 'To do' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Join Meetings' })).not.toHaveAttribute('aria-current');
  });

  it('opens the settings popover and closes it on Escape', async () => {
    const user = userEvent.setup();
    renderSidebar();
    await user.click(screen.getByRole('button', { name: /Settings/ }));
    expect(screen.getByRole('menu', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByRole('menuitemcheckbox', { name: /Dark Mode/ })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Settings/ })).toHaveFocus();
  });

  it('closes the popover on an outside click', async () => {
    const user = userEvent.setup();
    renderSidebar();
    await user.click(screen.getByRole('button', { name: /Settings/ }));
    await user.click(screen.getByRole('link', { name: 'Backgrounds' }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('shows the promo card for free users', () => {
    renderSidebar();
    expect(screen.getByRole('button', { name: 'Upgrade to Pro' })).toBeInTheDocument();
    expect(screen.queryByText('Pro ✓')).not.toBeInTheDocument();
  });

  it('hides the promo card and shows a badge for Pro users', () => {
    useEntitlementStore.setState({ isPro: true });
    renderSidebar();
    expect(screen.queryByRole('button', { name: 'Upgrade to Pro' })).not.toBeInTheDocument();
    expect(screen.getByText('Pro ✓')).toBeInTheDocument();
  });
});
