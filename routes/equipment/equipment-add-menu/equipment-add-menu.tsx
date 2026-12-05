import { useState } from 'react';
import { useRouter } from 'expo-router';
import { IconButton, Menu, useTheme } from 'react-native-paper';
import { ROUTES } from '@const/enums';
import { useAppSelector } from '@R/typed-hooks';
import { EQUIPMENT_ADD_MENU_TEST_IDS, EQUIPMENT_COPY } from '../const';

export default function EquipmentAddMenu() {
  const { colors } = useTheme();
  const { push } = useRouter();
  const { language } = useAppSelector(({ settings }) => settings);
  const [isVisible, setIsVisible] = useState(false);
  const copy = EQUIPMENT_COPY[language];

  const openNewEquipment = (type: 'bike' | 'shoes') => {
    setIsVisible(false);
    push({ pathname: `/${ROUTES.equipment}/${ROUTES.newEquipment}`, params: { type } });
  };

  return (
    <Menu
      visible={isVisible}
      onDismiss={() => setIsVisible(false)}
      elevation={3}
      contentStyle={{
        backgroundColor: colors.surface,
        borderColor: colors.outlineVariant,
        borderRadius: 14,
        borderWidth: 1,
      }}
      anchor={
        <IconButton
          accessibilityLabel={copy.add}
          accessibilityRole="button"
          icon="plus"
          onPress={() => setIsVisible(true)}
          testID={EQUIPMENT_ADD_MENU_TEST_IDS.trigger}
        />
      }>
      <Menu.Item
        leadingIcon="shoe-sneaker"
        title={copy.addShoes}
        testID={EQUIPMENT_ADD_MENU_TEST_IDS.shoes}
        onPress={() => openNewEquipment('shoes')}
      />
      <Menu.Item
        leadingIcon="bike"
        title={copy.addBike}
        testID={EQUIPMENT_ADD_MENU_TEST_IDS.bike}
        onPress={() => openNewEquipment('bike')}
      />
    </Menu>
  );
}
