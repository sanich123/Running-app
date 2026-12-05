import { screen } from '@testing-library/react-native';
import { formatNavigationDistance, NAVIGATION_GUIDANCE_COPY } from '@Routes/activity/navigation/guidance-const';
import { mockStore } from '@T/utils/mock-store';
import { renderWithProviders } from '@T/utils/test-utils';
import NavigationInstructionBanner from './navigation-instruction-banner';
import type { ActivityNavigationContextValue } from '@Routes/activity/navigation-context';

let mockNavigation: ActivityNavigationContextValue | null = null;

jest.mock('@Routes/activity/navigation-context', () => ({
  useActivityNavigationContext: () => mockNavigation,
}));

function createNavigation(isNavigationActive: boolean): ActivityNavigationContextValue {
  return {
    navigationTrackId: 'track-1',
    navigationRoute: [],
    isNavigationActive,
    hasNavigationStarted: true,
    isNavigationRouteVisible: true,
    nextNavigationManeuver: {
      id: 'turn-1',
      coordinate: [37.6, 55.7],
      distanceAlongRouteMeters: 500,
      direction: 'right',
      instruction: 'Поверните направо на следующей улице.',
      voiceInstruction: 'Поверните направо.',
      source: 'valhalla',
    },
    nextNavigationManeuverDistanceMeters: 500,
    startNavigationLabel: 'Start',
    pauseNavigationLabel: 'Pause',
    resumeNavigationLabel: 'Resume',
    finishNavigationLabel: 'Finish',
    showImportedRouteLabel: 'Show route',
    hideImportedRouteLabel: 'Hide route',
    downloadOfflineMapLabel: 'Download map',
    onToggleNavigationActive: jest.fn(),
    onToggleNavigationRouteVisibility: jest.fn(),
    onFinishNavigation: jest.fn(),
    onDownloadOfflineMap: jest.fn(),
  };
}

describe('NavigationInstructionBanner', () => {
  beforeEach(() => {
    mockNavigation = createNavigation(true);
  });

  it('shows the next localized instruction and distance while navigation is active', async () => {
    await renderWithProviders(<NavigationInstructionBanner />);

    const language = mockStore.getState().settings.language;
    expect(screen.getByTestId('navigation-instruction-banner')).toBeOnTheScreen();
    expect(
      screen.getByText(`${NAVIGATION_GUIDANCE_COPY[language].next} · ${formatNavigationDistance(500, language)}`),
    ).toBeOnTheScreen();
    expect(screen.getByText('Поверните направо на следующей улице.')).toBeOnTheScreen();
  });

  it('does not cover the map when navigation is paused', async () => {
    mockNavigation = createNavigation(false);
    await renderWithProviders(<NavigationInstructionBanner />);

    expect(screen.queryByTestId('navigation-instruction-banner')).toBeNull();
  });
});
