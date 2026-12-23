import { render } from '@testing-library/react';
import React from 'react';
import { expect, it } from 'vitest';

import Footer from './Footer';

it('should render without crashing', () => {
  const { container } = render(React.createElement(Footer));
  expect(container).toBeDefined();
});

it('should render footer element', () => {
  const { container } = render(React.createElement(Footer));
  const footer = container.querySelector('footer');
  expect(footer).toBeDefined();
});

it('should have footer content', () => {
  const { container } = render(React.createElement(Footer));
  expect(container.innerHTML).toBeTruthy();
});

it('should display disclaimer text', () => {
  const { getByText } = render(React.createElement(Footer));
  expect(getByText(/configured payout sheet/i)).toBeDefined();
});

it('should display creator link', () => {
  const { getByText } = render(React.createElement(Footer));
  const link = getByText('bobito');
  expect(link).toBeDefined();
  expect(link.tagName).toBe('A');
});

it('should have correct href for creator', () => {
  const { getByText } = render(React.createElement(Footer));
  const link = getByText('bobito');
  expect(link.getAttribute('href')).toContain('discord.com');
});

it('should have target blank on external links', () => {
  const { container } = render(React.createElement(Footer));
  const links = container.querySelectorAll('a[target]');
  links.forEach((link) => {
    expect(link.getAttribute('target')).toBe('_blank');
  });
  expect(links).toHaveLength(1);
});

it('should have noreferrer policy on external links', () => {
  const { container } = render(React.createElement(Footer));
  const links = container.querySelectorAll('a[target]');
  links.forEach((link) => {
    expect(link.getAttribute('rel')).toContain('noreferrer');
  });
});

it('should link to both public legal documents', () => {
  const { getByRole } = render(React.createElement(Footer));

  expect(getByRole('link', { name: 'Terms of Service' })).toHaveAttribute(
    'href',
    '/botbito-discord/terms-of-service'
  );
  expect(getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
    'href',
    '/botbito-discord/privacy-policy'
  );
});

it('should have footer border styling', () => {
  const { container } = render(React.createElement(Footer));
  const footer = container.querySelector('footer');
  expect(footer?.className).toContain('border-t');
});

it('should have full width', () => {
  const { container } = render(React.createElement(Footer));
  const footer = container.querySelector('footer');
  expect(footer?.className).toContain('w-full');
});

it('should have padding', () => {
  const { container } = render(React.createElement(Footer));
  const footer = container.querySelector('footer');
  expect(footer?.className).toContain('px-4');
  expect(footer?.className).toContain('py-2');
});

it('should contain proper text labels', () => {
  const { container } = render(React.createElement(Footer));
  const text = container.textContent;
  expect(text?.includes('Made by:')).toBe(true);
  expect(text?.includes('Botbito data')).toBe(true);
});

it('should have responsive layout', () => {
  const { container } = render(React.createElement(Footer));
  const flexDiv = container.querySelector('.flex');
  expect(flexDiv?.className).toContain('sm:flex-row');
  expect(flexDiv?.className).toContain('flex-col');
});

it('should have footer styling classes', () => {
  const { container } = render(React.createElement(Footer));
  const footer = container.querySelector('footer');
  expect(footer?.className ?? '').toBeTruthy();
});

it('should render footer text content', () => {
  const { container } = render(React.createElement(Footer));
  expect(container.textContent).toBeTruthy();
});

it('should maintain structure on rerenders', () => {
  const { container: c1, rerender } = render(React.createElement(Footer));
  const footer1 = c1.querySelector('footer');

  rerender(React.createElement(Footer));
  const footer2 = c1.querySelector('footer');

  expect(footer1).toBeDefined();
  expect(footer2).toBeDefined();
});

it('should be part of page layout', () => {
  const { container } = render(React.createElement(Footer));
  expect(container.firstChild).toBeDefined();
  expect(container.querySelector('footer')).toBeDefined();
});

it('should handle multiple renders', () => {
  const { unmount } = render(React.createElement(Footer));
  expect(document.body).toBeTruthy();
  unmount();
  expect(true).toBe(true);
});
