import type React from 'react';
import type { ReactNode } from 'react';
import { fireEvent, screen, userEvent } from '@testing-library/react-native';
import { LANGUAGES } from '@const/enums';
import { changeLanguage } from '@R/slices/settings/settings';
import { mockStore } from '@T/utils/mock-store';
import { renderWithProviders } from '@T/utils/test-utils';
import GroupsFilterControls from './groups-filter-controls';

jest.mock('@expo/ui/swift-ui', () => {
  const ReactModule = jest.requireActual('react') as typeof React;
  const {
    Pressable,
    Text: NativeText,
    View,
  } = jest.requireActual('react-native') as {
    Pressable: React.ComponentType<React.PropsWithChildren<{ onPress?: () => void; testID?: string }>>;
    Text: React.ComponentType<React.PropsWithChildren>;
    View: React.ComponentType<React.PropsWithChildren>;
  };
  return {
    Button: ({ label, onPress, testID }: { label: string; onPress: () => void; testID: string }) =>
      ReactModule.createElement(Pressable, { onPress, testID }, ReactModule.createElement(NativeText, null, label)),
    HStack: ({ children }: { children: ReactNode }) => ReactModule.createElement(View, null, children),
    Host: ({ children }: { children: ReactNode }) => ReactModule.createElement(View, null, children),
    Image: ({ systemName }: { systemName: string }) => ReactModule.createElement(NativeText, null, systemName),
    Menu: ({ children, label, testID }: { children: ReactNode; label: ReactNode; testID: string }) => {
      const [visible, setVisible] = ReactModule.useState(false);
      return ReactModule.createElement(
        View,
        null,
        ReactModule.createElement(Pressable, { onPress: () => setVisible((current) => !current), testID }, label),
        visible ? children : null,
      );
    },
    Text: ({ children }: { children: ReactNode }) => ReactModule.createElement(NativeText, null, children),
  };
});
jest.mock('@expo/ui/swift-ui/modifiers', () => ({
  accessibilityLabel: (label: string) => ({ accessibilityLabel: label }),
  foregroundStyle: (color: string) => ({ color }),
}));

describe('GroupsFilterControls', () => {
  beforeEach(() => mockStore.dispatch(changeLanguage(LANGUAGES.english)));

  it('changes sport and search filters and clears search', async () => {
    const onChange = jest.fn();
    await renderWithProviders(
      <GroupsFilterControls filters={{ scope: 'all', search: '', sport: null }} onChange={onChange} />,
    );

    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByTestId('groups-sport-filter'));
    await user.press(screen.getByTestId('groups-sport-filter-bike'));
    expect(onChange).toHaveBeenLastCalledWith({ scope: 'all', search: '', sport: 'bike' });

    await fireEvent.changeText(screen.getByTestId('search-groups'), 'morning');
    expect(onChange).toHaveBeenLastCalledWith({ scope: 'all', search: 'morning', sport: null });
    fireEvent.press(screen.getByTestId('clear-groups-search'));
    expect(onChange).toHaveBeenLastCalledWith({ scope: 'all', search: '', sport: null });
  });
});
