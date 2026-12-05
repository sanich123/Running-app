import type { GroupSport } from '@R/services/groups/types';

export const GROUP_SPORT_SYMBOLS = {
  run: 'figure.run',
  walk: 'figure.walk',
  hike: 'figure.hiking',
  bike: 'bicycle',
} as const satisfies Record<GroupSport, string>;
