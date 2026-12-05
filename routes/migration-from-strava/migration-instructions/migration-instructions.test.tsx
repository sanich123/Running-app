import type { ReactNode } from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { LANGUAGES } from '@const/enums';
import { changeLanguage } from '@R/slices/settings/settings';
import { mockStore } from '@T/utils/mock-store';
import { renderWithProviders } from '@T/utils/test-utils';
import {
  getMigrationSource,
  MIGRATION_SOURCES,
  MIGRATION_SOURCE_OPTIONS,
  type MigrationSource,
} from '@U/migration-strava/sources';
import { MIGRATION_SOURCE_INSTRUCTIONS, MIGRATION_STATES, STRAVA_EXPORT_URL } from '../const';
import type * as MigrationInstructionsModule from './migration-instructions';

const mockOpenLink = jest.fn();

jest.mock('expo-router', () => {
  const React = jest.requireActual('react');
  const { Pressable, Text } = jest.requireActual('react-native');

  return {
    Link: ({ children, href, testID }: { children: ReactNode; href: string; testID?: string }) =>
      React.createElement(
        Pressable,
        { testID, accessibilityRole: 'link', onPress: () => mockOpenLink(href) },
        React.createElement(Text, null, children),
      ),
  };
});

const MigrationInstructions = require('./migration-instructions').default as typeof MigrationInstructionsModule.default;

describe('MigrationInstructions', () => {
  it('falls back to the first supported source for an unknown stored value', () => {
    expect(getMigrationSource('unknown-source' as MigrationSource)).toBe(MIGRATION_SOURCE_OPTIONS[0]);
  });

  beforeEach(() => {
    mockStore.dispatch(changeLanguage(LANGUAGES.english));
    jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('opens the official export guide when the user follows the instructions link', async () => {
    await renderWithProviders(<MigrationInstructions copy={MIGRATION_STATES.english} />);

    expect(screen.queryByText(MIGRATION_STATES.english.docsOnly)).toBeNull();
    expect(screen.queryByText(MIGRATION_STATES.english.stravaTested)).toBeNull();

    fireEvent.press(screen.getByTestId('migration-export-instructions'));

    expect(Linking.openURL).toHaveBeenCalledWith(STRAVA_EXPORT_URL);
  });

  it('shows provider-specific COROS steps and the documentation-only notice without a hero block', async () => {
    const copy = MIGRATION_STATES.english;
    const sourceCopy = MIGRATION_SOURCE_INSTRUCTIONS.english[MIGRATION_SOURCES.coros];

    await renderWithProviders(<MigrationInstructions copy={copy} source={MIGRATION_SOURCES.coros} />);

    expect(screen.getByText(sourceCopy.moreInfo)).toBeOnTheScreen();
    expect(screen.getByText(sourceCopy.requestArchive)).toBeOnTheScreen();
    expect(screen.getByText(sourceCopy.prepareArchive)).toBeOnTheScreen();
    expect(screen.getByText(copy.docsOnly)).toBeOnTheScreen();
    expect(screen.queryByText(copy.ableToTransfer)).toBeNull();

    fireEvent.press(screen.getByTestId('migration-export-instructions'));

    expect(Linking.openURL).toHaveBeenCalledWith(getMigrationSource(MIGRATION_SOURCES.coros).instructionsUrl);
  });
});
