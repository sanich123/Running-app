import { LANGUAGES } from '@const/enums';
import { getActivityRecordCategoryLabel } from './const';
import type { ActivityRecordCategory } from '@R/runich-api/activity-types';

const categoryLabels: [ActivityRecordCategory, string, string][] = [
  ['1k', '1 km', '1 км'],
  ['3k', '3 km', '3 км'],
  ['5k', '5 km', '5 км'],
  ['10k', '10 km', '10 км'],
  ['half-marathon', 'Half marathon', 'Полумарафон'],
  ['marathon', 'Marathon', 'Марафон'],
  ['50k', '50 km', '50 км'],
  ['100k', '100 km', '100 км'],
  ['50mi', '50 mi (80.47 km)', '50 миль (80,47 км)'],
  ['100mi', '100 mi (160.93 km)', '100 миль (160,93 км)'],
];

describe('getActivityRecordCategoryLabel', () => {
  it.each(categoryLabels)('localizes %s', (category, englishLabel, russianLabel) => {
    expect(getActivityRecordCategoryLabel(category, LANGUAGES.english)).toBe(englishLabel);
    expect(getActivityRecordCategoryLabel(category, LANGUAGES.russian)).toBe(russianLabel);
  });
});
