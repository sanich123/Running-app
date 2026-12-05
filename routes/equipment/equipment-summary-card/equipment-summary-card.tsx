import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons/static';
import { StyleSheet, View } from 'react-native';
import { Button, Divider, ProgressBar, Text, useTheme } from 'react-native-paper';
import { EQUIPMENT_COPY } from '../const';
import { formatEquipmentDistance, getEquipmentDisplayName } from '../utils';
import type { EquipmentSummaryCardProps } from './types';

export default function EquipmentSummaryCard({
  equipment,
  language,
  isUpdating,
  showActions = true,
  onEdit,
  onRetire,
  onRestore,
}: EquipmentSummaryCardProps) {
  const { colors } = useTheme();
  const copy = EQUIPMENT_COPY[language];
  const isRetired = Boolean(equipment.retiredAt);
  const equipmentSubtitle = equipment.name ? [equipment.brand, equipment.model].filter(Boolean).join(' · ') : '';
  const distanceKm = formatEquipmentDistance(equipment.totalDistanceMeters, language);
  const limitKm = equipment.distanceLimitMeters
    ? formatEquipmentDistance(equipment.distanceLimitMeters, language)
    : null;
  const progress = equipment.distanceLimitMeters
    ? Math.min(equipment.totalDistanceMeters / equipment.distanceLimitMeters, 1)
    : 0;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
      <View style={styles.header}>
        <View style={[styles.iconBox, { backgroundColor: colors.surfaceVariant }]}>
          <MaterialDesignIcons
            name={equipment.type === 'bike' ? 'bike' : 'shoe-sneaker'}
            size={24}
            color={colors.primary}
          />
        </View>
        <View style={styles.titleContent}>
          <Text variant="titleLarge" numberOfLines={1}>
            {getEquipmentDisplayName(equipment, language)}
          </Text>
          <Text variant="bodyMedium" numberOfLines={1} style={{ color: colors.onSurfaceVariant }}>
            {equipmentSubtitle || (equipment.type === 'bike' ? copy.bike : copy.shoes)}
          </Text>
          {equipment.type === 'bike' && equipment.bikeType ? (
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {copy.bikeTypes[equipment.bikeType]}
            </Text>
          ) : null}
        </View>
        <View
          style={[styles.status, { backgroundColor: isRetired ? colors.surfaceVariant : colors.secondaryContainer }]}>
          <Text
            variant="labelSmall"
            style={{ color: isRetired ? colors.onSurfaceVariant : colors.onSecondaryContainer }}>
            {isRetired ? copy.retired : copy.active}
          </Text>
        </View>
      </View>
      <Divider style={styles.divider} />
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text variant="headlineSmall" style={styles.distance}>
            {distanceKm} {copy.distanceUnit}
          </Text>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            {copy.distance}
          </Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.outlineVariant }]} />
        <View style={styles.stat}>
          <Text variant="titleLarge" style={styles.distance}>
            {equipment.activityCount}
          </Text>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            {copy.workouts(equipment.activityCount)}
          </Text>
        </View>
      </View>
      {limitKm ? (
        <View style={styles.limitSection}>
          <View style={styles.limitLabel}>
            <Text variant="bodyMedium">
              {distanceKm} / {limitKm} {copy.distanceUnit}
            </Text>
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {Math.round(progress * 100)}%
            </Text>
          </View>
          <ProgressBar progress={progress} color={progress >= 1 ? colors.error : colors.primary} />
          {progress >= 1 ? (
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {copy.distanceLimitReached}
            </Text>
          ) : null}
        </View>
      ) : null}
      {showActions ? (
        <View style={styles.actions}>
          <Button mode="outlined" icon="pencil" onPress={onEdit} testID="equipment-edit-button">
            {copy.edit}
          </Button>
          <Button
            mode={isRetired ? 'contained' : 'text'}
            icon={isRetired ? 'archive-arrow-up-outline' : 'archive-outline'}
            loading={isUpdating}
            disabled={isUpdating}
            testID="equipment-retire-button"
            onPress={isRetired ? onRestore : onRetire}>
            {isRetired ? copy.restore : copy.retire}
          </Button>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, marginBottom: 14, padding: 16 },
  distance: { fontVariant: ['tabular-nums'] },
  header: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  iconBox: { alignItems: 'center', borderRadius: 14, height: 48, justifyContent: 'center', width: 48 },
  titleContent: { flex: 1, gap: 2, minWidth: 0 },
  status: { borderRadius: 9, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 5 },
  divider: { marginVertical: 14 },
  stats: { alignItems: 'center', flexDirection: 'row', gap: 20 },
  stat: { flex: 1, gap: 2 },
  statDivider: { height: 44, width: StyleSheet.hairlineWidth },
  limitSection: { gap: 8, marginTop: 16 },
  limitLabel: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  actions: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
});
