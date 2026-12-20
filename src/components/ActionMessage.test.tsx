import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ActionMessage } from './ActionMessage';

describe('ActionMessage', () => {
  it('renders nothing without a message', () => {
    const { container } = render(<ActionMessage message={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders success and error status roles', () => {
    const { rerender } = render(<ActionMessage message="Saved" />);
    expect(screen.getByRole('status')).toHaveTextContent('Saved');

    rerender(<ActionMessage message="Failed" tone="error" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Failed');
  });
});
