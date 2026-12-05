import { useRouter } from 'expo-router';
import { List, useTheme } from 'react-native-paper';
import { ROUTES } from '@const/enums';
import { useAppSelector } from '@R/typed-hooks';
import { EQUIPMENT_COPY } from '@Routes/equipment/const';
import { getEquipmentDisplayName } from '@Routes/equipment/utils';
import type { ActivityEquipmentResponse } from '@R/runich-api/activity-types';

export default function ActivityEquipmentCard({ equipment }: { equipment: ActivityEquipmentResponse }) {
  const { colors } = useTheme();
  const { push } = useRouter();
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = EQUIPMENT_COPY[language];

  return (
    <List.Item
      testID="activity-equipment-card"
      title={getEquipmentDisplayName(equipment, language)}
      description={equipment.type === 'bike' ? copy.bike : copy.shoes}
      left={(props) => <List.Icon {...props} icon={equipment.type === 'bike' ? 'bike' : 'shoe-sneaker'} />}
      right={(props) => <List.Icon {...props} icon="chevron-right" />}
      onPress={() => push({ pathname: `/${ROUTES.equipment}/[id]`, params: { id: equipment.id } })}
      style={{ backgroundColor: colors.surface, borderRadius: 16, borderColor: colors.outlineVariant, borderWidth: 1 }}
    />
  );
}
