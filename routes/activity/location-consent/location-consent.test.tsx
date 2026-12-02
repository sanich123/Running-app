import { screen, userEvent } from '@testing-library/react-native';
import { LANGUAGES, ROUTES } from '@const/enums';
import { changeLanguage } from '@R/slices/settings/settings';
import { mockStore } from '@T/utils/mock-store';
import { renderWithProviders } from '@T/utils/test-utils';
import LocationConsent from './location-consent';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

describe('location consent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStore.dispatch(changeLanguage(LANGUAGES.russian));
  });

  it('opens the Russian consent inside the app', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    await renderWithProviders(<LocationConsent accepted={false} onChange={onChange} />);

    await user.press(screen.getByRole('link'));

    expect(mockPush).toHaveBeenCalledWith(`/${ROUTES.locationConsent}`);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('toggles consent when the label is pressed', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    await renderWithProviders(<LocationConsent accepted={false} onChange={onChange} />);

    await user.press(screen.getByTestId('location-consent-label'));

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('shows a selected checkbox and deselects it when the label is pressed', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    await renderWithProviders(<LocationConsent accepted onChange={onChange} />);

    expect(screen.getByRole('checkbox')).toHaveProp('accessibilityState', { checked: true, disabled: false });
    await user.press(screen.getByTestId('location-consent-label'));

    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('shows an outlined unchecked box and sends the selected consent state', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    await renderWithProviders(<LocationConsent accepted={false} onChange={onChange} />);

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toHaveProp('accessibilityState', { checked: false, disabled: false });
    expect(screen.getByTestId('location-consent-checkbox-indicator')).toHaveStyle({ borderWidth: 2 });

    await user.press(checkbox);

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('opens the English consent inside the app', async () => {
    const user = userEvent.setup();
    mockStore.dispatch(changeLanguage(LANGUAGES.english));
    await renderWithProviders(<LocationConsent accepted={false} onChange={jest.fn()} />);

    await user.press(screen.getByRole('link'));

    expect(mockPush).toHaveBeenCalledWith(`/${ROUTES.locationConsentEnglish}`);
  });
});
