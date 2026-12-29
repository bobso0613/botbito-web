import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { DashboardSectionState } from '../../hooks/useDashboardSection';
import { DashboardResource } from './DashboardResource';

const section = <T,>(state: Partial<DashboardSectionState<T>>): DashboardSectionState<T> => ({
  data: null,
  error: null,
  errorStatus: null,
  guildId: 'guild-1',
  loading: false,
  reload: vi.fn(),
  ...state,
});

describe('DashboardResource', () => {
  it('shows a matching skeleton while reloading and invokes only its retry callback', () => {
    const reload = vi.fn();
    const { rerender } = render(
      <DashboardResource
        title="Payout"
        refreshLabel="payout"
        skeletonVariant="payout"
        state={section({ data: { amount: 1 }, loading: true, reload })}
      >
        {(data) => <p>{data.amount}</p>}
      </DashboardResource>
    );

    expect(screen.getByLabelText('Loading dashboard section')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Loading dashboard section').querySelectorAll('.h-24')
    ).toHaveLength(4);
    expect(screen.queryByText('1')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refresh payout' })).toBeDisabled();
    rerender(
      <DashboardResource
        title="Payout"
        refreshLabel="payout"
        skeletonVariant="payout"
        state={section({ data: { amount: 1 }, loading: false, reload })}
      >
        {(data) => <p>{data.amount}</p>}
      </DashboardResource>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Refresh payout' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('renders data and exposes a section-specific refresh error', () => {
    const reload = vi.fn();
    render(
      <DashboardResource
        title="Stats"
        refreshLabel="stats"
        skeletonVariant="stats"
        state={section({ data: { name: 'Test' }, error: 'Refresh failed', reload })}
      >
        {(data) => <p>{data.name}</p>}
      </DashboardResource>
    );

    expect(screen.getByText('Test')).toBeInTheDocument();
    const retry = screen.getByRole('button', { name: 'Refresh failed. Retry' });
    const alert = retry.closest('[role="alert"]');
    expect(alert).toHaveAttribute('title', 'Refresh failed');
    fireEvent.click(retry);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('is expanded by default and collapses from the header toggle', () => {
    render(
      <DashboardResource
        title="Stats"
        refreshLabel="stats"
        skeletonVariant="stats"
        state={section({ data: { name: 'Test' } })}
      >
        {(data) => <p>{data.name}</p>}
      </DashboardResource>
    );

    const collapse = screen.getByRole('button', { name: 'Collapse stats' });
    const content = document.getElementById(collapse.getAttribute('aria-controls') ?? '');
    expect(collapse).toHaveAttribute('aria-expanded', 'true');
    expect(content).toHaveAttribute('aria-hidden', 'false');
    expect(content).toHaveClass('grid-rows-[1fr]', 'duration-300', 'ease-in-out');
    expect(collapse.closest('section')).toHaveClass('self-stretch');

    fireEvent.click(collapse);

    expect(screen.getByRole('button', { name: 'Expand stats' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    expect(content).toHaveAttribute('aria-hidden', 'true');
    expect(content).toHaveAttribute('inert');
    expect(content).toHaveClass('grid-rows-[0fr]');
    expect(screen.getByRole('button', { name: 'Expand stats' }).closest('section')).toHaveClass(
      'self-start'
    );
  });
});
