import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Cooldowns, PersonalStats, TipHistory } from './MemberSections';

describe('MemberSections', () => {
  it('shows unavailable personal stats distinctly from an empty result', () => {
    render(<PersonalStats data={{ stats: { personal: null, guild: [] } }} />);

    expect(screen.getByText('Personal stats unavailable.')).toBeInTheDocument();
    expect(screen.queryByText('No personal stats are available yet.')).not.toBeInTheDocument();
  });

  it('sorts personal stats alphabetically', () => {
    render(
      <PersonalStats
        data={{
          stats: {
            personal: [
              { name: 'Zulu', amount: -2, joinedRuns: 1, totalRuns: 1 },
              { name: 'Alpha', amount: 1, joinedRuns: 1, totalRuns: 1 },
              { name: 'Neutral', amount: 0, joinedRuns: 0, totalRuns: 1 },
            ],
            guild: [],
          },
        }}
      />
    );

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringContaining('Alpha'),
      expect.stringContaining('Neutral'),
      expect.stringContaining('Zulu'),
    ]);
    expect(screen.getByText('1 z')).toHaveClass('text-emerald-300');
    expect(screen.getByText('-2 z')).toHaveClass('text-red-300');
    expect(screen.getByText('0 z')).toHaveClass('text-slate-300');

    fireEvent.change(screen.getByRole('combobox', { name: 'Sort your stats' }), {
      target: { value: 'alphabetical-descending' },
    });
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringContaining('Zulu'),
      expect.stringContaining('Neutral'),
      expect.stringContaining('Alpha'),
    ]);
  });

  it('sorts personal stats by amount in either direction', () => {
    render(
      <PersonalStats
        data={{
          stats: {
            personal: [
              { name: 'Middle', amount: 5, joinedRuns: 1, totalRuns: 1 },
              { name: 'Highest', amount: 10, joinedRuns: 1, totalRuns: 1 },
              { name: 'Lowest', amount: -2, joinedRuns: 1, totalRuns: 1 },
            ],
            guild: [],
          },
        }}
      />
    );

    const sort = screen.getByRole('combobox', { name: 'Sort your stats' });
    fireEvent.change(sort, { target: { value: 'amount-ascending' } });
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringContaining('Lowest'),
      expect.stringContaining('Middle'),
      expect.stringContaining('Highest'),
    ]);

    fireEvent.change(sort, { target: { value: 'amount-descending' } });
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringContaining('Highest'),
      expect.stringContaining('Middle'),
      expect.stringContaining('Lowest'),
    ]);
  });

  it('pluralizes cooldown attempt counts', () => {
    render(
      <Cooldowns
        data={{
          cooldowns: {
            rangeStart: null,
            rangeEnd: null,
            instances: [
              {
                name: 'One',
                attempts: 0,
                maximumAttempts: 1,
                availableAt: null,
              },
              {
                name: 'Unlimited',
                attempts: 1,
                maximumAttempts: 0,
                availableAt: null,
              },
            ],
          },
        }}
      />
    );

    expect(screen.getByText('0 of 1 attempt')).toBeInTheDocument();
    expect(screen.getByText('1 run')).toBeInTheDocument();
  });

  it('marks exhausted attempts with amber text and strikethrough', () => {
    render(
      <Cooldowns
        data={{
          cooldowns: {
            rangeStart: null,
            rangeEnd: null,
            instances: [
              {
                name: 'Below',
                attempts: 1,
                maximumAttempts: 2,
                availableAt: null,
              },
              {
                name: 'At limit',
                attempts: 2,
                maximumAttempts: 2,
                availableAt: null,
              },
              {
                name: 'Beyond limit',
                attempts: 3,
                maximumAttempts: 2,
                availableAt: null,
              },
              {
                name: 'Unlimited',
                attempts: 4,
                maximumAttempts: 0,
                availableAt: null,
              },
            ],
          },
        }}
      />
    );

    expect(screen.getByText('1 of 2 attempts')).toHaveClass('text-emerald-300');
    expect(screen.getByText('1 of 2 attempts')).not.toHaveClass('line-through');
    expect(screen.getByText('2 of 2 attempts')).toHaveClass('text-amber-300', 'line-through');
    expect(screen.getByText('3 of 2 attempts')).toHaveClass('text-amber-300', 'line-through');
    expect(screen.getByText('4 runs')).toHaveClass('text-emerald-300');
    expect(screen.getByText('4 runs')).not.toHaveClass('line-through');
  });
});

describe('TipHistory', () => {
  it('paginates tips and exposes full dates in tooltips', () => {
    render(
      <TipHistory
        currentUserId="from"
        data={{
          tips: Array.from({ length: 16 }, (_, index) => ({
            id: `tip-${index}`,
            from: { id: 'from', displayName: `Alice ${index + 1}`, discordTag: 'alice' },
            to: { id: 'to', displayName: 'Bob', discordTag: 'bob' },
            amount: index + 1,
            timestamp: Date.UTC(2026, 0, 16 - index),
          })),
        }}
      />
    );

    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
    const firstDate = screen.getAllByText(/ago|in /)[0];
    expect(firstDate).toHaveAttribute('title');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
  });

  it('uses red styling for sent tip amounts', () => {
    render(
      <TipHistory
        currentUserId="alice"
        data={{
          tips: [
            {
              id: 'tip-sent',
              from: { id: 'alice', displayName: 'Alice', discordTag: 'alice' },
              to: { id: 'bob', displayName: 'Bob', discordTag: 'bob' },
              amount: 25,
              timestamp: Date.now(),
            },
          ],
        }}
      />
    );

    expect(screen.getByText('-25 z')).toHaveClass('text-red-300');
  });
  it('moves back from the clamped tip page after refreshed data shrinks', () => {
    const tips = Array.from({ length: 31 }, (_, index) => ({
      id: `tip-${index}`,
      from: { id: 'from', displayName: `Alice ${index + 1}`, discordTag: 'alice' },
      to: { id: 'to', displayName: 'Bob', discordTag: 'bob' },
      amount: index + 1,
      timestamp: Date.UTC(2026, 0, 31 - index),
    }));
    const { rerender } = render(<TipHistory currentUserId="to" data={{ tips }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Page 3 of 3')).toBeInTheDocument();

    rerender(<TipHistory currentUserId="to" data={{ tips: tips.slice(0, 16) }} />);
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));

    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
  });
});
