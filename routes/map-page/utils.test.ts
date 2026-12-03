import { LANGUAGES } from '@const/enums';
import { formatRecordDuration, formatRecordTime } from './utils';

describe('map page record formatting', () => {
  it('formats record duration with and without hours', () => {
    expect(formatRecordDuration(300_000)).toBe('5:00');
    expect(formatRecordDuration(3_723_000)).toBe('1:02:03');
  });

  it('formats record times in the requested language and time zone', () => {
    const value = '2026-01-01T00:00:00.000Z';

    expect(formatRecordTime(value, 'UTC', LANGUAGES.english)).toMatch(/12:00:00/);
    expect(formatRecordTime(value, 'Europe/Moscow', LANGUAGES.russian)).toMatch(/03:00:00/);
    expect(formatRecordTime(value, undefined, LANGUAGES.russian)).toContain(':');
  });
});
