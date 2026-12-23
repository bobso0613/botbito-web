import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';

import { UserMenu } from './UserMenu';

const renderMenu = () =>
  render(
    <MemoryRouter>
      <UserMenu
        user={{
          id: 'user-1',
          username: 'botbito',
          displayName: 'Botbito',
          avatarUrl: null,
        }}
      />
    </MemoryRouter>
  );

beforeEach(() => {
  window.sessionStorage.clear();
});

describe('UserMenu', () => {
  it('does not show the display name in a tooltip', async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.hover(screen.getByRole('button', { name: 'Open account menu' }));

    expect(screen.getAllByText('Botbito')).toHaveLength(1);
  });

  it('closes after navigating to a legal document', async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(screen.getByRole('button', { name: 'Open account menu' }));
    await user.click(screen.getByRole('menuitem', { name: 'Terms of Service' }));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes when Escape is pressed', async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(screen.getByRole('button', { name: 'Open account menu' }));
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('clears the selected guild before logging out', async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem('botbito.selected-guild', 'guild-1');
    renderMenu();

    await user.click(screen.getByRole('button', { name: 'Open account menu' }));
    const logoutLink = screen.getByRole('menuitem', { name: 'Log out' });
    logoutLink.addEventListener('click', (event) => event.preventDefault());
    await user.click(logoutLink);

    expect(window.sessionStorage.getItem('botbito.selected-guild')).toBeNull();
  });
});
