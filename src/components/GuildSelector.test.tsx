import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { GuildSelectionList, GuildSelector } from './GuildSelector';

describe('GuildSelector', () => {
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
