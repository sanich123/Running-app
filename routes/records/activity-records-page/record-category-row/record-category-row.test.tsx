import { fireEvent, screen } from '@testing-library/react-native';
import { LANGUAGES } from '@const/enums';
import { renderWithProviders } from '@T/utils/test-utils';
import { ACTIVITY_RECORDS_COPY } from '../const';
import RecordCategoryRow from './record-category-row';
import type { ActivityRecordItemResponse } from '@R/runich-api/activity-types';

const bestRecord: ActivityRecordItemResponse = {
  activityId: 'activity-1',
  title: 'Morning run',
  date: '2026-10-01T10:00:00.000Z',
  timeZone: 'Europe/Moscow',
  distance: 5_000,
  duration: 1_800_000,
  locationName: 'Moscow',
  source: null,
  category: '1k',
  durationMilliseconds: 240_000,
  startAt: '2026-10-01T10:00:00.000Z',
  endAt: '2026-10-01T10:04:00.000Z',
  startPointIndex: 0,
  startFraction: 0,
  endPointIndex: 4,
  endFraction: 0,
  excludedFromRecords: false,
};

describe('RecordCategoryRow', () => {
  it('shows a localized distance and its best time, then opens that distance', async () => {
    const onSelectCategory = jest.fn();
    await renderWithProviders(
      <RecordCategoryRow
        best={bestRecord}
        category="1k"
        copy={ACTIVITY_RECORDS_COPY[LANGUAGES.english]}
        language={LANGUAGES.english}
        onSelectCategory={onSelectCategory}
      />,
    );

    expect(screen.getByText('1 km')).toBeOnTheScreen();
    expect(screen.getByText(/4:00/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('record-category-1k'));
    expect(onSelectCategory).toHaveBeenCalledWith('1k');
  });

  it('shows the empty label when the category has no record', async () => {
    const copy = ACTIVITY_RECORDS_COPY[LANGUAGES.russian];
    await renderWithProviders(
      <RecordCategoryRow category="3k" copy={copy} language={LANGUAGES.russian} onSelectCategory={jest.fn()} />,
    );

    expect(screen.getByText(copy.noRecord)).toBeOnTheScreen();
  });
});
