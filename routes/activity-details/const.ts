import { lazy } from 'react';
import { LANGUAGES } from '@const/enums';

export const LazyUsersSettingsIcons = lazy(() => import('@S/users-settings-icons/users-settings-icons'));

export const ACTIVITY_RECORD_MAP_COPY = {
  [LANGUAGES.english]: {
    title: 'Show record segment on map',
    description: 'Segment and its recorded time',
  },
  [LANGUAGES.russian]: {
    title: 'Показать рекордный отрезок на карте',
    description: 'Отрезок и время его прохождения',
  },
} as const;
