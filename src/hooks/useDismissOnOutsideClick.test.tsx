import { fireEvent, renderHook } from '@testing-library/react';
import type { RefObject } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { useDismissOnOutsideClick } from './useDismissOnOutsideClick';

const renderDismissHook = () => {
  const root = document.createElement('div');
  const child = document.createElement('button');
  root.appendChild(child);
  document.body.appendChild(root);
  const rootRef = { current: root } as RefObject<HTMLElement | null>;
  const onDismiss = vi.fn();
  const hook = renderHook(() => useDismissOnOutsideClick(rootRef, onDismiss));
  return { child, hook, onDismiss, root };
};

describe('useDismissOnOutsideClick', () => {
  it('ignores clicks inside the root and dismisses outside clicks', () => {
    const { child, onDismiss, root } = renderDismissHook();

    fireEvent.pointerDown(child);
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.pointerDown(document.body);
    expect(onDismiss).toHaveBeenCalledOnce();
    root.remove();
  });

  it('dismisses on Escape and removes listeners on unmount', () => {
    const { hook, onDismiss, root } = renderDismissHook();

    fireEvent.keyDown(document, { key: 'Enter' });
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledOnce();

    hook.unmount();
    fireEvent.pointerDown(document.body);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledOnce();
    root.remove();
  });
});
