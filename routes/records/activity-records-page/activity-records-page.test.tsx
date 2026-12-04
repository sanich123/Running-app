import type * as ReactModule from 'react';
import type { ReactNode } from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import type * as ReactNativeModule from 'react-native';
import { LANGUAGES, ROUTES } from '@const/enums';
import { runichApi } from '@R/runich-api/runich-api';
import { changeLanguage } from '@R/slices/settings/settings';
import { BASE_URL } from '@T/utils/handlers';
import { mockStore, setMockUserId } from '@T/utils/mock-store';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import ActivityRecordsPage from './activity-records-page';
import { ACTIVITY_RECORDS_COPY } from './const';

const mockPush = jest.fn();
const mockSearchParams: { userId?: string; category?: string } = { userId: 'records-owner' };

jest.mock('expo-router', () => {
  const React = require('react') as typeof ReactModule;
  const { Text } = require('react-native') as Pick<typeof ReactNativeModule, 'Text'>;
  const Screen = ({ options }: { options?: { headerRight?: () => ReactNode } }) => options?.headerRight?.() ?? null;
  const ToolbarContainer = ({ children }: { children?: ReactNode }) =>
    React.createElement(React.Fragment, null, children);
  const MenuAction = ({ children, onPress }: { children?: ReactNode; onPress?: () => void }) =>
    React.createElement(Text, { onPress }, children);
  const Toolbar = Object.assign(ToolbarContainer, { Menu: ToolbarContainer, MenuAction });
  return {
    Stack: { Screen, Toolbar },
    useLocalSearchParams: () => mockSearchParams,
    useRouter: () => ({ push: mockPush }),
  };
});
jest.mock('@S/error-toast/error-toast', () => ({ errorToast: jest.fn() }));

function makeRecord(activityId: string, durationMilliseconds: number, excludedFromRecords = false) {
  return {
    activityId,
    title: `Run ${activityId}`,
    date: '2026-10-01T10:00:00.000Z',
    timeZone: 'Europe/Moscow',
    distance: 5_000,
    duration: 1_800_000,
    locationName: 'Moscow',
    source: 'healthkit',
    category: '1k',
    durationMilliseconds,
    startAt: '2026-10-01T10:00:00.000Z',
    endAt: '2026-10-01T10:05:00.000Z',
    startPointIndex: 0,
    startFraction: 0,
    endPointIndex: 10,
    endFraction: 0,
    excludedFromRecords,
  };
}

describe('ActivityRecordsPage', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockSearchParams.userId = 'records-owner';
    delete mockSearchParams.category;
    mockStore.dispatch(runichApi.util.resetApiState());
    mockStore.dispatch(changeLanguage(LANGUAGES.russian));
    mockStore.dispatch(setMockUserId('records-owner'));
  });

  it('lists record categories, highlights ultramarathon distances, and opens a distance list', async () => {
    server.use(
      http.get(`${BASE_URL}/activity/records-owner/records`, () =>
        HttpResponse.json({
          profileAvailable: true,
          pendingAnalysisCount: 0,
          failedAnalysisCount: 0,
          categories: [
            { id: '1k', distanceMeters: 1_000, best: makeRecord('best-1k', 240_000) },
            { id: '50mi', distanceMeters: 80_467.2, best: null },
          ],
        }),
      ),
    );

    await renderWithProviders(<ActivityRecordsPage />);

    expect(await screen.findByTestId('record-category-1k')).toBeOnTheScreen();
    expect(screen.getByText('Ультрамарафон')).toBeOnTheScreen();
    expect(screen.getByText('50 миль (80,47 км)')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('record-category-1k'));
    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith({
        pathname: `/${ROUTES.records}`,
        params: { userId: 'records-owner', category: '1k' },
      }),
    );
  });

  it('opens the activity with its record category and lets the owner restore an excluded activity', async () => {
    mockSearchParams.category = '1k';
    let restored = false;
    let exclusionBody: { excluded: boolean } | null = null;
    server.use(
      http.get(`${BASE_URL}/activity/records-owner/records`, ({ request }) => {
        const searchParams = new URL(request.url).searchParams;
        if (searchParams.get('includeExcluded') === 'true') {
          return HttpResponse.json({
            profileAvailable: true,
            pendingAnalysisCount: 0,
            failedAnalysisCount: 0,
            category: '1k',
            distanceMeters: 1_000,
            records: [makeRecord('excluded-activity', 330_000, !restored)],
          });
        }
        return HttpResponse.json({
          profileAvailable: true,
          pendingAnalysisCount: 1,
          failedAnalysisCount: 0,
          category: '1k',
          distanceMeters: 1_000,
          records: [makeRecord('fast-activity', 240_000), makeRecord('slower-activity', 250_000)],
        });
      }),
      http.patch(`${BASE_URL}/activity/excluded-activity/records-exclusion`, async ({ request }) => {
        exclusionBody = (await request.json()) as { excluded: boolean };
        restored = !exclusionBody.excluded;
        return HttpResponse.json({ id: 'excluded-activity', excludedFromRecords: !restored });
      }),
    );

    await renderWithProviders(<ActivityRecordsPage />);

    expect(await screen.findByTestId('activity-record-fast-activity')).toBeOnTheScreen();
    expect(screen.getByTestId('activity-record-slower-activity')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('activity-record-fast-activity'));
    expect(mockPush).toHaveBeenCalledWith(`/${ROUTES.activity}/fast-activity?recordCategory=1k`);

    const headerMenuTrigger = screen.queryByTestId('records-header-menu-trigger');
    if (headerMenuTrigger) {
      await fireEvent.press(headerMenuTrigger);
      await fireEvent.press(screen.getByTestId('records-header-toggle-excluded'));
    } else {
      await fireEvent.press(screen.getByText(ACTIVITY_RECORDS_COPY[LANGUAGES.russian].showExcluded));
    }
    expect(await screen.findByText(ACTIVITY_RECORDS_COPY[LANGUAGES.russian].excludedTitle)).toBeOnTheScreen();
    expect(await screen.findByTestId('activity-record-excluded-activity')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('record-exclusion-excluded-activity'));

    await waitFor(() => expect(exclusionBody).toEqual({ excluded: false }));
  });
});
