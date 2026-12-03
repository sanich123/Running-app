import { StyleSheet, View } from 'react-native';
import { Button, Divider, ProgressBar, Text, useTheme } from 'react-native-paper';
import { EQUIPMENT_COPY } from '../const';
import { formatEquipmentDistance, getEquipmentDisplayName } from '../utils';
import type { EquipmentSummaryCardProps } from './types';

export default function EquipmentSummaryCard({
  equipment,
  language,
  isUpdating,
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
      <Text variant="titleMedium">{copy.details}</Text>
      <Text variant="headlineSmall">{getEquipmentDisplayName(equipment, language)}</Text>
      {equipmentSubtitle ? <Text variant="bodyMedium">{equipmentSubtitle}</Text> : null}
      {equipment.type === 'bike' && equipment.bikeType ? (
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          {copy.bikeTypes[equipment.bikeType]}
        </Text>
      ) : null}
      {isRetired ? (
        <Text variant="labelLarge" style={{ color: colors.error }}>
          {copy.retired}
        </Text>
      ) : null}
      <Divider />
      <Text variant="titleLarge" style={styles.distance}>
        {distanceKm} {copy.distanceUnit}
      </Text>
      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        {copy.workouts(equipment.activityCount)}
      </Text>
      {limitKm ? (
        <View style={styles.limitSection}>
          <Text variant="bodyMedium">
            {distanceKm} / {limitKm} {copy.distanceUnit}
          </Text>
          <ProgressBar progress={progress} color={progress >= 1 ? colors.error : colors.primary} />
          {progress >= 1 ? (
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {copy.distanceLimitReached}
            </Text>
          ) : null}
        </View>
      ) : null}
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
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, gap: 10, padding: 16 },
  distance: { fontVariant: ['tabular-nums'] },
  limitSection: { gap: 8 },
  actions: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4 },
});
