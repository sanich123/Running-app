import type React from 'react';
import type { ReactNode } from 'react';
import { fireEvent, screen, userEvent } from '@testing-library/react-native';
import { renderWithProviders } from '@T/utils/test-utils';
import { MIGRATION_SOURCES } from '@U/migration-strava/sources';
import MigrationSourceSelectorIOS from './migration-source-selector.ios';
import type * as MigrationSourceSelectorModule from './migration-source-selector';

const MigrationSourceSelector = require('./migration-source-selector.tsx')
  .default as typeof MigrationSourceSelectorModule.default;

jest.mock('@expo/ui/swift-ui', () => {
  const ReactModule = jest.requireActual('react') as typeof React;
  const {
    Pressable,
    Text: NativeText,
    View,
  } = jest.requireActual('react-native') as {
    Pressable: React.ComponentType<
      React.PropsWithChildren<{ disabled?: boolean; onPress?: () => void; testID?: string }>
    >;
    Text: React.ComponentType<React.PropsWithChildren>;
    View: React.ComponentType<React.PropsWithChildren>;
  };

  return {
    Button: ({ label, onPress, testID }: { label: string; onPress: () => void; testID: string }) =>
      ReactModule.createElement(Pressable, { onPress, testID }, ReactModule.createElement(NativeText, null, label)),
    HStack: ({ children }: { children: ReactNode }) => ReactModule.createElement(View, null, children),
    Host: ({ children }: { children: ReactNode }) => ReactModule.createElement(View, null, children),
    Image: ({ systemName }: { systemName: string }) => ReactModule.createElement(NativeText, null, systemName),
    Menu: ({
      children,
      label,
      modifiers,
      testID,
    }: {
      children: ReactNode;
      label: ReactNode;
      modifiers?: { disabled?: boolean }[];
      testID: string;
    }) => {
      const isDisabled = modifiers?.some(({ disabled }) => disabled) ?? false;
      return ReactModule.createElement(
        View,
        null,
        ReactModule.createElement(Pressable, { disabled: isDisabled, testID }, label),
        children,
      );
    },
    Text: ({ children }: { children: ReactNode }) => ReactModule.createElement(NativeText, null, children),
  };
});

jest.mock('@expo/ui/swift-ui/modifiers', () => ({
  accessibilityLabel: (label: string) => ({ accessibilityLabel: label }),
  disabled: (value: boolean) => ({ disabled: value }),
  foregroundStyle: (color: string) => ({ color }),
}));

describe('MigrationSourceSelector', () => {
  it('lets the user select an import source from the Paper menu', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const onChange = jest.fn();
    await renderWithProviders(<MigrationSourceSelector value={null} onChange={onChange} />);

    await user.press(screen.getByTestId('migration-source-picker'));
    fireEvent.press(await screen.findByTestId(`migration-source-${MIGRATION_SOURCES.coros}`));

    expect(onChange).toHaveBeenCalledWith(MIGRATION_SOURCES.coros);
  });

  it('uses the native SwiftUI menu to select a source on iOS', async () => {
    const onChange = jest.fn();
    await renderWithProviders(<MigrationSourceSelectorIOS value={MIGRATION_SOURCES.coros} onChange={onChange} />);

    fireEvent.press(screen.getByTestId('migration-source-picker'));
    fireEvent.press(await screen.findByTestId(`migration-source-${MIGRATION_SOURCES.runkeeper}`));

    expect(onChange).toHaveBeenCalledWith(MIGRATION_SOURCES.runkeeper);
  });

  it('disables the native menu while a migration is active', async () => {
    await renderWithProviders(
      <MigrationSourceSelectorIOS value={MIGRATION_SOURCES.strava} onChange={jest.fn()} disabled />,
    );

    expect(screen.getByTestId('migration-source-picker')).toBeDisabled();
  });
});
