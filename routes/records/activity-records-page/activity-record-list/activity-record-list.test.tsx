import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { LANGUAGES } from '@const/enums';
import { BASE_URL } from '@T/utils/handlers';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import { ACTIVITY_RECORDS_COPY } from '../const';
import ActivityRecordList from './activity-record-list';
import type { ActivityRecordItemResponse } from '@R/runich-api/activity-types';

const record: ActivityRecordItemResponse = {
  activityId: 'excluded-activity',
  title: 'Evening run',
  date: '2026-10-01T10:00:00.000Z',
  timeZone: 'Europe/Moscow',
  distance: 5_000,
  duration: 1_800_000,
  locationName: 'Moscow',
  source: 'healthkit',
  category: '1k',
  durationMilliseconds: 240_000,
  startAt: '2026-10-01T10:00:00.000Z',
  endAt: '2026-10-01T10:04:00.000Z',
  startPointIndex: 0,
  startFraction: 0,
  endPointIndex: 4,
  endFraction: 0,
  excludedFromRecords: true,
};

describe('ActivityRecordList', () => {
  const copy = ACTIVITY_RECORDS_COPY[LANGUAGES.russian];

  it('shows processing and failure states and lets the owner restore and open a workout', async () => {
    const onOpenActivity = jest.fn();
    const onToggleExcluded = jest.fn();
    let updateBody: { excluded: boolean } | null = null;
    server.use(
      http.patch(`${BASE_URL}/activity/${record.activityId}/records-exclusion`, async ({ request }) => {
        updateBody = (await request.json()) as { excluded: boolean };
        return HttpResponse.json({ id: record.activityId, excludedFromRecords: false });
      }),
    );

    await renderWithProviders(
      <ActivityRecordList
        copy={copy}
        failedAnalysisCount={2}
        isOwner
        language={LANGUAGES.russian}
        onOpenActivity={onOpenActivity}
        onToggleExcluded={onToggleExcluded}
        pendingAnalysisCount={3}
        records={[record]}
        showExcluded
      />,
    );

    expect(screen.getByText(copy.processing.replace('{count}', '3'))).toBeOnTheScreen();
    expect(screen.getByText(copy.failed)).toBeOnTheScreen();
    expect(screen.getByText(copy.excludedTitle)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('records-show-excluded'));
    await fireEvent.press(screen.getByTestId(`activity-record-${record.activityId}`));
    await fireEvent.press(screen.getByTestId(`record-exclusion-${record.activityId}`));

    expect(onToggleExcluded).toHaveBeenCalledTimes(1);
    expect(onOpenActivity).toHaveBeenCalledWith(record);
    await waitFor(() => expect(updateBody).toEqual({ excluded: false }));
  });

  it('shows the empty excluded state for the owner', async () => {
    await renderWithProviders(
      <ActivityRecordList
        copy={copy}
        failedAnalysisCount={0}
        isOwner
        language={LANGUAGES.russian}
        onOpenActivity={jest.fn()}
        onToggleExcluded={jest.fn()}
        pendingAnalysisCount={0}
        records={[]}
        showExcluded
      />,
    );

    expect(screen.getByText(copy.noExcluded)).toBeOnTheScreen();
  });

  it('hides owner controls from other profiles and explains an empty record list', async () => {
    await renderWithProviders(
      <ActivityRecordList
        copy={copy}
        failedAnalysisCount={0}
        isOwner={false}
        language={LANGUAGES.russian}
        onOpenActivity={jest.fn()}
        onToggleExcluded={jest.fn()}
        pendingAnalysisCount={0}
        records={[]}
        showExcluded={false}
      />,
    );

    expect(screen.getByText(copy.empty)).toBeOnTheScreen();
    expect(screen.queryByTestId('records-show-excluded')).toBeNull();
  });
});
