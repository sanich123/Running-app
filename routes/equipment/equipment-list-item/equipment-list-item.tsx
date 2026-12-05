import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons/static';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';
import { ROUTES } from '@const/enums';
import { useAppSelector } from '@R/typed-hooks';
import { EQUIPMENT_COPY } from '../const';
import { formatEquipmentDistance, getEquipmentDisplayName, getEquipmentSubtitle } from '../utils';
import type { EquipmentResponse } from '@R/services/equipment/types';

export default function EquipmentListItem({ item }: { item: EquipmentResponse }) {
  const { colors } = useTheme();
  const { push } = useRouter();
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = EQUIPMENT_COPY[language];
  const subtitle = [
    getEquipmentSubtitle(item),
    `${formatEquipmentDistance(item.totalDistanceMeters, language)} ${copy.distanceUnit}`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <TouchableRipple
      testID={`equipment-item-${item.id}`}
      accessibilityRole="button"
      onPress={() => push({ pathname: `/${ROUTES.equipment}/[id]`, params: { id: item.id } })}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
      <View style={styles.row}>
        <View style={[styles.iconBox, { backgroundColor: colors.surfaceVariant }]}>
          <MaterialDesignIcons name={item.type === 'bike' ? 'bike' : 'shoe-sneaker'} size={22} color={colors.primary} />
        </View>
        <View style={styles.content}>
          <Text variant="titleMedium" numberOfLines={1}>
            {getEquipmentDisplayName(item, language)}
          </Text>
          <Text variant="bodySmall" numberOfLines={1} style={{ color: colors.onSurfaceVariant }}>
            {subtitle}
          </Text>
          <View style={styles.metadata}>
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {copy.workouts(item.activityCount)}
            </Text>
            {item.isDefault ? (
              <View style={[styles.badge, { backgroundColor: colors.secondaryContainer }]}>
                <Text variant="labelSmall" style={{ color: colors.onSecondaryContainer }}>
                  {copy.defaultBadge}
                </Text>
              </View>
            ) : null}
            {item.retiredAt ? (
              <View style={[styles.badge, { backgroundColor: colors.surfaceVariant }]}>
                <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
                  {copy.retired}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
        <Icon source="chevron-right" size={22} color={colors.onSurfaceVariant} />
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 12 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  iconBox: { alignItems: 'center', borderRadius: 12, height: 42, justifyContent: 'center', width: 42 },
  content: { flex: 1, gap: 3, minWidth: 0 },
  metadata: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
});
