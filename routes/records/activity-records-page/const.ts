import { LANGUAGES } from '@const/enums';
import type { ActivityRecordCategory } from '@R/runich-api/activity-types';

export const ACTIVITY_RECORD_CATEGORIES: ActivityRecordCategory[] = [
  '1k',
  '3k',
  '5k',
  '10k',
  'half-marathon',
  'marathon',
  '50mi',
  '100mi',
  '50k',
  '100k',
];

export const ACTIVITY_STANDARD_RECORD_CATEGORIES = ACTIVITY_RECORD_CATEGORIES.slice(0, 6);
export const ACTIVITY_ULTRA_RECORD_CATEGORIES = ACTIVITY_RECORD_CATEGORIES.slice(6);
export const ACTIVITY_RECORD_PODIUM_COLORS = ['#f6c453', '#c0c7d1', '#cd7f32'];

export const ACTIVITY_RECORDS_COPY = {
  [LANGUAGES.english]: {
    records: 'Running records',
    ultra: 'Ultramarathon',
    processing: 'Records are being calculated for {count} activities.',
    failed: 'Some activities could not be analyzed. Their records are not included.',
    noRecord: 'No record yet',
    empty: 'No activities for this distance yet.',
    showExcluded: 'Show excluded activities',
    hideExcluded: 'Hide excluded activities',
    recordActions: 'Record list actions',
    activityActions: 'Activity record actions',
    place: '{rank} place',
    restore: 'Restore activity to records',
    exclude: 'Remove activity from all records',
    excludedTitle: 'Excluded activities',
    noExcluded: 'No excluded activities for this distance.',
  },
  [LANGUAGES.russian]: {
    records: 'Беговые рекорды',
    ultra: 'Ультрамарафон',
    processing: 'Идёт расчёт рекордов для тренировок: {count}.',
    failed: 'Не удалось проанализировать некоторые тренировки. Их рекорды не учитываются.',
    noRecord: 'Пока нет рекорда',
    empty: 'Пока нет тренировок на эту дистанцию.',
    showExcluded: 'Показать исключённые тренировки',
    hideExcluded: 'Скрыть исключённые тренировки',
    recordActions: 'Действия со списком рекордов',
    activityActions: 'Действия с тренировкой',
    place: '{rank}-е место',
    restore: 'Вернуть тренировку в рекорды',
    exclude: 'Убрать тренировку из всех рекордов',
    excludedTitle: 'Исключённые тренировки',
    noExcluded: 'На этой дистанции нет исключённых тренировок.',
  },
} as const;

export type ActivityRecordsCopy = (typeof ACTIVITY_RECORDS_COPY)[keyof typeof ACTIVITY_RECORDS_COPY];

export function getActivityRecordCategoryLabel(category: ActivityRecordCategory, language: string) {
  const isEnglish = language === LANGUAGES.english;
  const labels: Record<ActivityRecordCategory, string> = {
    '1k': isEnglish ? '1 km' : '1 км',
    '3k': isEnglish ? '3 km' : '3 км',
    '5k': isEnglish ? '5 km' : '5 км',
    '10k': isEnglish ? '10 km' : '10 км',
    'half-marathon': isEnglish ? 'Half marathon' : 'Полумарафон',
    marathon: isEnglish ? 'Marathon' : 'Марафон',
    '50k': isEnglish ? '50 km' : '50 км',
    '100k': isEnglish ? '100 km' : '100 км',
    '50mi': isEnglish ? '50 mi (80.47 km)' : '50 миль (80,47 км)',
    '100mi': isEnglish ? '100 mi (160.93 km)' : '100 миль (160,93 км)',
  };
  return labels[category];
}
