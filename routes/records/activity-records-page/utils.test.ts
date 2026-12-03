import { LANGUAGES } from '@const/enums';
import { formatActivityRecordDate, formatActivityRecordDuration, getSingleParam } from './utils';

describe('activity records formatting', () => {
  it('formats durations with and without hours', () => {
    expect(formatActivityRecordDuration(240_000)).toBe('4:00');
    expect(formatActivityRecordDuration(3_723_000)).toBe('1:02:03');
  });

  it('formats dates in the selected language and reads single route parameters', () => {
    const date = '2026-10-01T10:00:00.000Z';
    const englishDate = formatActivityRecordDate(date, LANGUAGES.english);
    const russianDate = formatActivityRecordDate(date, LANGUAGES.russian);

    expect(englishDate).toContain('2026');
    expect(russianDate).toContain('2026');
    expect(englishDate).not.toBe(russianDate);
    expect(getSingleParam(['owner-1', 'owner-2'])).toBe('owner-1');
    expect(getSingleParam('owner-1')).toBe('owner-1');
    expect(getSingleParam(undefined)).toBeUndefined();
  });
});
