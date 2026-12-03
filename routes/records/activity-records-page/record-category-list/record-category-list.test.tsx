import { fireEvent, screen } from '@testing-library/react-native';
import { LANGUAGES } from '@const/enums';
import { renderWithProviders } from '@T/utils/test-utils';
import { ACTIVITY_RECORDS_COPY } from '../const';
import RecordCategoryList from './record-category-list';
import type { ActivityRecordCategoryResponse } from '@R/runich-api/activity-types';

describe('RecordCategoryList', () => {
  it('shows best times, empty categories, and opens the selected distance', async () => {
    const onSelectCategory = jest.fn();
    const categories: ActivityRecordCategoryResponse[] = [
      {
        id: '1k',
        distanceMeters: 1_000,
        best: {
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
        },
      },
      { id: '3k', distanceMeters: 3_000, best: null },
    ];

    await renderWithProviders(
      <RecordCategoryList
        categories={categories}
        copy={ACTIVITY_RECORDS_COPY[LANGUAGES.russian]}
        language={LANGUAGES.russian}
        onSelectCategory={onSelectCategory}
      />,
    );

    expect(screen.getByText(/4:00/)).toBeOnTheScreen();
    expect(screen.getByText('1 км')).toBeOnTheScreen();
    expect(screen.getAllByText(ACTIVITY_RECORDS_COPY[LANGUAGES.russian].noRecord).length).toBeGreaterThan(1);
    expect(screen.getByText(ACTIVITY_RECORDS_COPY[LANGUAGES.russian].ultra)).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('record-category-1k'));

    expect(onSelectCategory).toHaveBeenCalledWith('1k');
  });
});
