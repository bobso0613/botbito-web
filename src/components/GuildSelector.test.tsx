import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { GuildSelectionList, GuildSelector } from './GuildSelector';

describe('GuildSelector', () => {
  it('sorts both guild lists alphabetically without mutating input', async () => {
    const user = userEvent.setup();
    const guilds = ['Zulu', 'alpha', 'Bravo'].map((name, index) => ({
      id: `guild-${index}`,
      name,
      iconUrl: null,
      isPayoutEnabled: true,
      isSignupEnabled: true,
      permissions: { administrator: false, manageGuild: false },
    }));
    const originalOrder = guilds.map((guild) => guild.id);

    render(
      <MemoryRouter initialEntries={['/guilds']}>
        <Routes>
          <Route
            path="/guilds"
            element={
              <>
                <GuildSelector guilds={guilds} />
                <GuildSelectionList guilds={guilds} />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    const selectionList = screen.getByRole('listbox', { name: 'Available Discord servers' });
    expect(
      within(selectionList)
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual([
      expect.stringContaining('alpha'),
      expect.stringContaining('Bravo'),
      expect.stringContaining('Zulu'),
    ]);

    await user.click(screen.getByRole('button', { name: 'Select Discord server' }));
    const dropdown = screen.getByRole('listbox', { name: 'Discord servers' });
    expect(
      within(dropdown)
        .getAllByRole('option')
        .slice(1)
        .map((option) => option.textContent)
    ).toEqual([
      expect.stringContaining('alpha'),
      expect.stringContaining('Bravo'),
      expect.stringContaining('Zulu'),
    ]);
    expect(guilds.map((guild) => guild.id)).toEqual(originalOrder);
  });

  it('uses server wording and shows full server names in tooltips', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/guilds/guild-1']}>
        <Routes>
          <Route
            path="/guilds/:guildId"
            element={
              <GuildSelector
                guilds={[
                  {
                    id: 'guild-1',
                    name: 'A Discord server with a very long name',
                    iconUrl: null,
                    isPayoutEnabled: true,
                    isSignupEnabled: true,
                    permissions: { administrator: true, manageGuild: true },
                  },
                ]}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    const trigger = screen.getByRole('button', { name: 'Select Discord server' });
    await user.hover(trigger);
    expect(screen.getAllByText('A Discord server with a very long name')).toHaveLength(1);

    await user.click(trigger);
    expect(screen.getByRole('listbox', { name: 'Discord servers' })).toBeInTheDocument();

    const option = screen.getByRole('option', {
      name: 'A Discord server with a very long name',
    });
    expect(option).toHaveClass('w-full', 'cursor-pointer');
    expect(option.querySelector('span.truncate')).toHaveClass('min-w-0', 'flex-1');

    await user.hover(option);
    expect(screen.getAllByText('A Discord server with a very long name')).toHaveLength(3);
  });

  it('keeps the navbar selector synchronized with an inline server selection', async () => {
    const user = userEvent.setup();
    const guilds = [
      {
        id: 'guild-1',
        name: 'First server',
        iconUrl: null,
        isPayoutEnabled: true,
        isSignupEnabled: true,
        permissions: { administrator: false, manageGuild: false },
      },
      {
        id: 'guild-2',
        name: 'Second server',
        iconUrl: null,
        isPayoutEnabled: true,
        isSignupEnabled: true,
        permissions: { administrator: false, manageGuild: false },
      },
    ];
    const selectorContent = (
      <>
        <GuildSelector guilds={guilds} />
        <GuildSelectionList guilds={guilds} />
      </>
    );

    render(
      <MemoryRouter initialEntries={['/guilds']}>
        <Routes>
          <Route path="/guilds" element={selectorContent} />
          <Route path="/guilds/:guildId" element={selectorContent} />
        </Routes>
      </MemoryRouter>
    );

    const secondServer = screen.getByRole('option', { name: 'Second server' });
    expect(secondServer).toHaveClass('min-w-0');
    expect(secondServer.lastElementChild).toHaveClass('shrink-0');

    await user.click(secondServer);

    expect(screen.getByRole('button', { name: 'Select Discord server' })).toHaveTextContent(
      'Second server'
    );
    expect(window.sessionStorage.getItem('botbito.selected-guild')).toBe('guild-2');
  });
});
