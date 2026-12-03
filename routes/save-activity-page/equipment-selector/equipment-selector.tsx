import { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Button, Menu, Text, useTheme } from 'react-native-paper';
import { ROUTES } from '@const/enums';
import { useGetEquipmentQuery } from '@R/services/equipment/equipment';
import { useAppSelector } from '@R/typed-hooks';
import { EQUIPMENT_COPY } from '@Routes/equipment/const';
import { getEquipmentDisplayName, getEquipmentTypeForSport } from '@Routes/equipment/utils';
import { useManualActivityParams, useSetManualActivityParams } from '../manual-activity-params';
import type { EquipmentResponse } from '@R/services/equipment/types';

export default function EquipmentSelector() {
  const { colors } = useTheme();
  const { push } = useRouter();
  const { language } = useAppSelector(({ settings }) => settings);
  const { equipmentId, sport, isEditingActivity } = useManualActivityParams();
  const { setEquipmentId } = useSetManualActivityParams();
  const equipmentType = getEquipmentTypeForSport(sport);
  const { data: equipment, isLoading, isError, refetch } = useGetEquipmentQuery(undefined, { skip: !equipmentType });
  const [isMenuVisible, setIsMenuVisible] = useState(false);
  const copy = EQUIPMENT_COPY[language];
  const matchingEquipment = useMemo(
    () =>
      equipmentType
        ? (equipment ?? []).filter(
            (item) =>
              item.type === equipmentType && (!item.retiredAt || (isEditingActivity && item.id === equipmentId)),
          )
        : [],
    [equipment, equipmentId, equipmentType, isEditingActivity],
  );
  const selectedEquipment = matchingEquipment.find(({ id }) => id === equipmentId) ?? null;

  useEffect(() => {
    if (!equipmentType || !equipment) return;
    const defaultEquipment = equipment.find((item) => item.type === equipmentType && !item.retiredAt && item.isDefault);
    if (equipmentId === undefined) {
      if (defaultEquipment) setEquipmentId(defaultEquipment.id);
      return;
    }
    if (equipmentId !== 'none' && !matchingEquipment.some((item) => item.id === equipmentId)) {
      setEquipmentId(defaultEquipment?.id ?? 'none');
    }
  }, [equipment, equipmentId, equipmentType, matchingEquipment, setEquipmentId]);

  if (!equipmentType) return null;

  const selectEquipment = (id: string) => {
    setEquipmentId(id);
    setIsMenuVisible(false);
  };

  const openNewEquipment = () => {
    setIsMenuVisible(false);
    push({ pathname: `/${ROUTES.equipment}/${ROUTES.newEquipment}`, params: { type: equipmentType } });
  };

  const menuItems: EquipmentResponse[] = matchingEquipment;
  const selectedTitle = selectedEquipment
    ? getEquipmentDisplayName(selectedEquipment, language)
    : copy.withoutEquipment;

  return (
    <View style={[styles.container, { borderColor: colors.outlineVariant }]}>
      <Text variant="labelLarge">{copy.chooseEquipment}</Text>
      {isLoading ? (
        <ActivityIndicator size="small" />
      ) : isError ? (
        <View style={styles.errorRow}>
          <Text variant="bodySmall" style={{ color: colors.error }}>
            {copy.failedToLoad}
          </Text>
          <Button compact onPress={() => void refetch()}>
            {copy.retry}
          </Button>
        </View>
      ) : (
        <Menu
          visible={isMenuVisible}
          onDismiss={() => setIsMenuVisible(false)}
          anchor={
            <Button
              mode="outlined"
              icon={equipmentType === 'bike' ? 'bike' : 'shoe-sneaker'}
              contentStyle={styles.buttonContent}
              testID="equipment-selector-trigger"
              onPress={() => setIsMenuVisible(true)}>
              {selectedTitle}
            </Button>
          }>
          <Menu.Item title={copy.withoutEquipment} onPress={() => selectEquipment('none')} />
          {menuItems.map((item) => (
            <Menu.Item
              key={item.id}
              leadingIcon={item.type === 'bike' ? 'bike' : 'shoe-sneaker'}
              title={`${getEquipmentDisplayName(item, language)}${item.retiredAt ? ` (${copy.retired})` : ''}`}
              onPress={() => selectEquipment(item.id)}
            />
          ))}
        </Menu>
      )}
      {matchingEquipment.length || isError ? null : (
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          {copy.noEquipmentForSport}
        </Text>
      )}
      <Button mode="text" icon="plus" compact onPress={openNewEquipment}>
        {copy.addFirst}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderBottomWidth: StyleSheet.hairlineWidth, gap: 8, paddingVertical: 12 },
  buttonContent: { justifyContent: 'flex-start' },
  errorRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
});
