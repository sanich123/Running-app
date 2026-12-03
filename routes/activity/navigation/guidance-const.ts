import { LANGUAGES } from '@const/enums';
import type { NavigationGuidanceDirection } from '@U/activity-track/navigation-guidance-types';

export const NAVIGATION_GUIDANCE_COPY = {
  [LANGUAGES.english]: { next: 'Next', now: 'Now' },
  [LANGUAGES.russian]: { next: 'Далее', now: 'Сейчас' },
} as const;

export function getNavigationManeuverGlyph(direction: NavigationGuidanceDirection) {
  if (direction === 'left') return '↰';
  if (direction === 'right') return '↱';
  if (direction === 'roundabout') return '↻';
  return '↑';
}

export function formatNavigationDistance(distanceMeters: number, language: LANGUAGES) {
  if (distanceMeters <= 10) return NAVIGATION_GUIDANCE_COPY[language].now;
  if (distanceMeters >= 1_000) {
    const kilometers = (distanceMeters / 1_000).toFixed(1);
    return language === LANGUAGES.russian ? `${kilometers.replace('.', ',')} км` : `${kilometers} km`;
  }
  const meters = Math.max(10, Math.round(distanceMeters / 10) * 10);
  return language === LANGUAGES.russian ? `${meters} м` : `${meters} m`;
}
