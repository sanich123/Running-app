import type { PropsWithChildren } from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '@T/utils/test-utils';
import NavigationManeuverLayer from './navigation-maneuver-layer';
import type { ActivityNavigationContextValue } from '@Routes/activity/navigation-context';

let mockNavigation: ActivityNavigationContextValue | null = null;

jest.mock('@rnmapbox/maps', () => {
  const { View } = jest.requireActual('react-native');
  return {
    MarkerView: ({ children }: PropsWithChildren) => <View>{children}</View>,
  };
});

jest.mock('@Routes/activity/navigation-context', () => ({
  useActivityNavigationContext: () => mockNavigation,
}));

function createNavigation(isNavigationRouteVisible: boolean): ActivityNavigationContextValue {
  return {
    navigationTrackId: 'track-1',
    navigationRoute: [],
    isNavigationActive: false,
    hasNavigationStarted: false,
    isNavigationRouteVisible,
    navigationProgressMeters: 50,
    navigationManeuvers: [
      {
        id: 'passed-turn',
        coordinate: [37.6, 55.7],
        distanceAlongRouteMeters: 20,
        direction: 'left',
        instruction: 'Turn left.',
        voiceInstruction: 'Turn left.',
        source: 'valhalla',
      },
      {
        id: 'next-turn',
        coordinate: [37.61, 55.71],
        distanceAlongRouteMeters: 90,
        direction: 'left',
        instruction: 'Turn left.',
        voiceInstruction: 'Turn left.',
        source: 'valhalla',
      },
      {
        id: 'straight',
        coordinate: [37.62, 55.72],
        distanceAlongRouteMeters: 150,
        direction: 'straight',
        instruction: 'Continue.',
        voiceInstruction: 'Continue.',
        source: 'valhalla',
      },
      {
        id: 'roundabout',
        coordinate: [37.63, 55.73],
        distanceAlongRouteMeters: 300,
        direction: 'roundabout',
        instruction: 'Enter the roundabout.',
        voiceInstruction: 'Enter the roundabout.',
        source: 'valhalla',
      },
    ],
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

describe('NavigationManeuverLayer', () => {
  it('marks upcoming turns and roundabouts while omitting passed and straight maneuvers', async () => {
    mockNavigation = createNavigation(true);
    await renderWithProviders(<NavigationManeuverLayer />);

    expect(screen.getByTestId('navigation-maneuver-next-turn')).toBeOnTheScreen();
    expect(screen.getByTestId('navigation-maneuver-roundabout')).toBeOnTheScreen();
    expect(screen.queryByTestId('navigation-maneuver-passed-turn')).toBeNull();
    expect(screen.queryByTestId('navigation-maneuver-straight')).toBeNull();
  });

  it('hides turn markers when the selected track is hidden', async () => {
    mockNavigation = createNavigation(false);
    await renderWithProviders(<NavigationManeuverLayer />);

    expect(screen.queryByTestId('navigation-maneuver-next-turn')).toBeNull();
  });
});
