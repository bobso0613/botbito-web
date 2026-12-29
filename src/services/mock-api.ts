import type { GuildDashboardAvailableRuns } from '../types/api';

const instanceNames = [
  'Abyss Lake',
  'Echoes of Thanatos',
  'Endless Tower',
  'Hazy Forest',
  'Sealed Shrine',
];

/**
 * Creates a stable-sized set of future runs for local dashboard testing.
 * @returns Twenty-five available runs with varied occupancy and metadata.
 */
export const getMockAvailableRuns = (): GuildDashboardAvailableRuns => ({
  availableRuns: Array.from({ length: 25 }, (_, index) => {
    const slotCount = 18 + (index % 7);
    const signupCount = Math.min(slotCount, 8 + ((index * 3) % 17));
    const startsAt = Date.now() + (index + 1) * 45 * 60 * 1000;
    return {
      id: `mock-run-${index + 1}`,
      channelId: `mock-channel-${(index % 5) + 1}`,
      channelName: `run-${(index % 5) + 1}`,
      title: `${instanceNames[index % instanceNames.length]} Run ${index + 1}`,
      organizerName: index % 3 === 0 ? 'Alice' : `Organizer ${(index % 4) + 1}`,
      timestamp: startsAt,
      instanceType: instanceNames[index % instanceNames.length],
      emoji: ['🗼', '🌲', '🌊', '🔥', '✨'][index % 5],
      signupCount,
      slotCount,
      reserveCount: index % 4,
      notes: index % 2 === 0 ? 'Testing a longer list of available runs.' : null,
    };
  }),
});
