import { LANGUAGES } from '@const/enums';

export const SAVE_ACTIVITY_MEDIA_ERROR_COPY = {
  addMediaFailed: 'Не удалось добавить медиа к активности',
} as const;

export const MANUAL_ACTIVITY_ROUTE_IMPORT = {
  [LANGUAGES.english]: {
    importRoute: 'Import GPS route',
    replaceRoute: 'Replace GPS route',
    supportedFormats: 'GPX, TCX, FIT, KML, GeoJSON',
    routeImported: (pointCount: number) => `GPS route imported · ${pointCount} points`,
    removeRoute: 'Remove route',
    unsupportedFormat: 'Choose a GPX, TCX, FIT, KML, or GeoJSON file',
    importFailed: 'Failed to import the route',
  },
  [LANGUAGES.russian]: {
    importRoute: 'Импортировать GPS-трек',
    replaceRoute: 'Заменить GPS-трек',
    supportedFormats: 'GPX, TCX, FIT, KML, GeoJSON',
    routeImported: (pointCount: number) => `GPS-трек импортирован · ${pointCount} точек`,
    removeRoute: 'Удалить трек',
    unsupportedFormat: 'Выберите файл GPX, TCX, FIT, KML или GeoJSON',
    importFailed: 'Не удалось импортировать трек',
  },
} as const;
