export const MIGRATION_SOURCES = {
  strava: 'strava',
  garminConnect: 'garmin-connect',
  coros: 'coros',
  runkeeper: 'runkeeper',
  adidasRunning: 'adidas-running',
} as const;

export type MigrationSource = (typeof MIGRATION_SOURCES)[keyof typeof MIGRATION_SOURCES];

export const MIGRATION_SOURCE_OPTIONS: {
  id: MigrationSource;
  label: string;
  instructionsUrl: string;
}[] = [
  {
    id: MIGRATION_SOURCES.strava,
    label: 'Strava',
    instructionsUrl:
      'https://support.strava.com/hc/en-us/articles/216918437-Exporting-your-Data-and-Bulk-Export#h_01GG58HC4F1BGQ9PQZZVANN6WF',
  },
  {
    id: MIGRATION_SOURCES.garminConnect,
    label: 'Garmin Connect',
    instructionsUrl: 'https://support.garmin.com/en-SG/?faq=W1TvTPW8JZ6LfJSfK512Q8',
  },
  {
    id: MIGRATION_SOURCES.coros,
    label: 'COROS',
    instructionsUrl: 'https://support.coros.com/hc/en-us/articles/33125636125204-Bulk-Export-Historical-Activity-Data',
  },
  {
    id: MIGRATION_SOURCES.runkeeper,
    label: 'Runkeeper',
    instructionsUrl: 'https://help.runkeeper.com/en/hc/how-to-export-your-runkeeper-data',
  },
  {
    id: MIGRATION_SOURCES.adidasRunning,
    label: 'adidas Running',
    instructionsUrl: 'https://www.adidas.ie/help/adidas-runtastic/exporting-account-data',
  },
];

export function getMigrationSource(source: MigrationSource) {
  return MIGRATION_SOURCE_OPTIONS.find((option) => option.id === source) ?? MIGRATION_SOURCE_OPTIONS[0];
}
