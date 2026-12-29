import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  type DashboardRowAnchor,
  useInitialDashboardRowHeight,
} from './useInitialDashboardRowHeight';

interface RowHeightHarnessProps {
  requestsSettled: boolean;
  leftHeight: number;
  rightHeight: number;
  anchorSide?: DashboardRowAnchor;
}

const RowHeightHarness = ({
  requestsSettled,
  leftHeight,
  rightHeight,
  anchorSide,
}: RowHeightHarnessProps) => {
  const { leftRef, rightRef } = useInitialDashboardRowHeight(requestsSettled, anchorSide);
  return (
    <div>
      <div ref={leftRef} data-testid="left" data-height={leftHeight} />
      <div ref={rightRef} data-testid="right" data-height={rightHeight} />
    </div>
  );
};

const getLeftHeight = () => screen.getByTestId('left').style.height;
const getRightHeight = () => screen.getByTestId('right').style.height;

beforeEach(() => {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    value: 1280,
  });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function getHeight(this: HTMLElement) {
      return new DOMRect(0, 0, 100, Number(this.dataset.height ?? 0));
    }
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useInitialDashboardRowHeight', () => {
  it('caps the taller column to the shorter initial height without recalculating', () => {
    const { rerender } = render(
      <RowHeightHarness requestsSettled={false} leftHeight={300} rightHeight={600} />
    );
    expect(getLeftHeight()).toBe('');
    expect(getRightHeight()).toBe('');

    rerender(<RowHeightHarness requestsSettled leftHeight={300} rightHeight={600} />);
    expect(getLeftHeight()).toBe('');
    expect(getRightHeight()).toBe('300px');

    rerender(<RowHeightHarness requestsSettled leftHeight={100} rightHeight={900} />);
    expect(getLeftHeight()).toBe('');
    expect(getRightHeight()).toBe('300px');
  });

  it.each([
    ['left', 640, 320, '', '640px'],
    ['right', 320, 640, '640px', ''],
  ] as const)(
    'preserves the %s anchor height',
    (anchorSide, leftHeight, rightHeight, expectedLeft, expectedRight) => {
      render(
        <RowHeightHarness
          requestsSettled
          leftHeight={leftHeight}
          rightHeight={rightHeight}
          anchorSide={anchorSide}
        />
      );

      expect(getLeftHeight()).toBe(expectedLeft);
      expect(getRightHeight()).toBe(expectedRight);
    }
  );

  it('caps a taller left column when there is no anchor', () => {
    render(<RowHeightHarness requestsSettled leftHeight={600} rightHeight={300} />);

    expect(getLeftHeight()).toBe('300px');
    expect(getRightHeight()).toBe('');
  });

  it('does not apply an explicit height to equally sized columns', () => {
    render(<RowHeightHarness requestsSettled leftHeight={400} rightHeight={400} />);

    expect(getLeftHeight()).toBe('');
    expect(getRightHeight()).toBe('');
  });

  it('does not measure paired rows below the desktop breakpoint', () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 768,
    });

    render(<RowHeightHarness requestsSettled leftHeight={300} rightHeight={600} />);

    expect(getLeftHeight()).toBe('');
    expect(getRightHeight()).toBe('');
  });
});
