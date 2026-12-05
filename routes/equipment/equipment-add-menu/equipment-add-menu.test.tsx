import { fireEvent, screen } from '@testing-library/react-native';
import { LANGUAGES, ROUTES } from '@const/enums';
import { changeLanguage } from '@R/slices/settings/settings';
import { mockStore } from '@T/utils/mock-store';
import { renderWithProviders } from '@T/utils/test-utils';
import { EQUIPMENT_ADD_MENU_TEST_IDS } from '../const';
import EquipmentAddMenu from './equipment-add-menu';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

describe('EquipmentAddMenu', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockStore.dispatch(changeLanguage(LANGUAGES.russian));
  });

  it('opens the two gear creation options and navigates to running shoes', async () => {
    await renderWithProviders(<EquipmentAddMenu />);
    expect(screen.queryByTestId(EQUIPMENT_ADD_MENU_TEST_IDS.shoes)).toBeNull();

    await fireEvent.press(screen.getByTestId(EQUIPMENT_ADD_MENU_TEST_IDS.trigger));
    await fireEvent.press(screen.getByTestId(EQUIPMENT_ADD_MENU_TEST_IDS.shoes));

    expect(mockPush).toHaveBeenCalledWith({
      pathname: `/${ROUTES.equipment}/${ROUTES.newEquipment}`,
      params: { type: 'shoes' },
    });
  });

  it('opens bicycle creation from its own menu item', async () => {
    await renderWithProviders(<EquipmentAddMenu />);
    await fireEvent.press(screen.getByTestId(EQUIPMENT_ADD_MENU_TEST_IDS.trigger));
    await fireEvent.press(screen.getByTestId(EQUIPMENT_ADD_MENU_TEST_IDS.bike));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: `/${ROUTES.equipment}/${ROUTES.newEquipment}`,
      params: { type: 'bike' },
    });
  });
});
