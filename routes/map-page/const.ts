import { LANGUAGES } from '@const/enums';

export const MAP_PAGE_COPY = {
  [LANGUAGES.english]: {
    hiddenMap: 'The owner hid this workout map',
    recordSegment: 'Record segment',
    gpsAnomalies: 'Suspicious GPS segments: {count}',
    gpsAnomalyHint: 'Highlighted in red on the route',
    normalizeRoute: 'Clean GPS jumps',
    restoreRoute: 'Restore original route',
    normalized: 'Route cleaned. The original route is saved and can be restored.',
    restored: 'Original route restored.',
    noJumpsToNormalize: 'No repairable GPS jumps were found.',
    tooManyPoints: 'Too many points would be removed, so the route was left unchanged.',
    routeTooShort: 'The route would be too short after cleaning, so it was left unchanged.',
  },
  [LANGUAGES.russian]: {
    hiddenMap: 'Владелец скрыл карту этой тренировки',
    recordSegment: 'Рекордный отрезок',
    gpsAnomalies: 'Подозрительные GPS-сегменты: {count}',
    gpsAnomalyHint: 'Они выделены красным на маршруте',
    normalizeRoute: 'Убрать скачки GPS',
    restoreRoute: 'Вернуть исходный трек',
    normalized: 'Трек очищен. Исходная версия сохранена, её можно вернуть.',
    restored: 'Исходный трек восстановлен.',
    noJumpsToNormalize: 'Не найдено скачков, которые можно исправить автоматически.',
    tooManyPoints: 'При очистке удалилось бы слишком много точек. Трек оставлен без изменений.',
    routeTooShort: 'После очистки трек стал бы слишком коротким. Изменений нет.',
  },
} as const;
