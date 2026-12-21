import { describe, expect, it } from 'vitest';

import { deriveAppBasename } from './app-basename';

describe('deriveAppBasename', () => {
  it.each([
    ['/', '/'],
    ['', '/'],
    ['/botbito-web/', '/botbito-web'],
  ])('derives the router basename from %j', (baseUrl, expected) => {
    expect(deriveAppBasename(baseUrl)).toBe(expected);
  });
});
