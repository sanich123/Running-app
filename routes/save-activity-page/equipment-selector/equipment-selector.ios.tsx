import { useEffect, useMemo } from 'react';
import { Host } from '@expo/ui';
import { Button as NativeMenuButton, HStack, Image, Menu, Text as NativeText } from '@expo/ui/swift-ui';
import { accessibilityLabel, foregroundStyle, frame, lineLimit, truncationMode } from '@expo/ui/swift-ui/modifiers';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Button as PaperButton, IconButton, Text as PaperText, useTheme } from 'react-native-paper';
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

  const selectEquipment = (id: string) => setEquipmentId(id);
  const openNewEquipment = () =>
    push({ pathname: `/${ROUTES.equipment}/${ROUTES.newEquipment}`, params: { type: equipmentType } });
  const menuItems: EquipmentResponse[] = matchingEquipment;
  const selectedTitle = selectedEquipment
    ? getEquipmentDisplayName(selectedEquipment, language)
    : copy.withoutEquipment;
  const triggerLabel = `${copy.chooseEquipment}: ${selectedTitle}`;

  return (
    <View style={[styles.container, { borderColor: colors.outlineVariant }]}>
      <PaperText variant="labelLarge">{copy.chooseEquipment}</PaperText>
      <View style={styles.selectorRow}>
        {isLoading ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : isError ? (
          <View style={[styles.errorRow, styles.selectorHost]}>
            <PaperText style={[styles.errorText, { color: colors.error }]}>{copy.failedToLoad}</PaperText>
            <PaperButton compact onPress={() => void refetch()}>
              {copy.retry}
            </PaperButton>
          </View>
        ) : (
          <View style={styles.selectorHost}>
            <Host matchContents seedColor={colors.primary}>
              <Menu
                label={
                  <HStack
                    spacing={4}
                    modifiers={[
                      accessibilityLabel(triggerLabel),
                      foregroundStyle(colors.primary),
                      frame({ maxWidth: Infinity, alignment: 'leading' }),
                    ]}>
                    <NativeText modifiers={[lineLimit(1), truncationMode('tail')]}>{selectedTitle}</NativeText>
                    <Image systemName="chevron.down" size={14} color={colors.primary} />
                  </HStack>
                }
                testID="equipment-selector-trigger">
                <NativeMenuButton
                  label={copy.withoutEquipment}
                  systemImage={equipmentId === 'none' ? 'checkmark' : undefined}
                  testID="equipment-selector-none"
                  onPress={() => selectEquipment('none')}
                />
                {menuItems.map((item) => (
                  <NativeMenuButton
                    key={item.id}
                    label={`${getEquipmentDisplayName(item, language)}${item.retiredAt ? ` (${copy.retired})` : ''}`}
                    systemImage={
                      item.id === equipmentId ? 'checkmark' : item.type === 'bike' ? 'bicycle' : 'figure.run'
                    }
                    testID={`equipment-selector-${item.id}`}
                    onPress={() => selectEquipment(item.id)}
                  />
                ))}
              </Menu>
            </Host>
          </View>
        )}
        <IconButton
          testID="equipment-selector-add"
          accessibilityLabel={copy.addFirst}
          icon="plus"
          size={20}
          mode="contained-tonal"
          style={styles.addButton}
          onPress={openNewEquipment}
        />
      </View>
      {matchingEquipment.length || isError ? null : (
        <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          {copy.noEquipmentForSport}
        </PaperText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderBottomWidth: StyleSheet.hairlineWidth, gap: 8, paddingVertical: 12 },
  selectorRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  selectorHost: { flex: 1, minWidth: 0 },
  errorRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  errorText: { flex: 1 },
  addButton: { borderRadius: 20, height: 40, margin: 0, width: 40 },
});
