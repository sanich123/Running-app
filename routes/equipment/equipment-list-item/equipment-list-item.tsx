import { useRouter } from 'expo-router';
import { List } from 'react-native-paper';
import { ROUTES } from '@const/enums';
import { useAppSelector } from '@R/typed-hooks';
import { EQUIPMENT_COPY } from '../const';
import { formatEquipmentDistance, getEquipmentDisplayName, getEquipmentSubtitle } from '../utils';
import type { EquipmentResponse } from '@R/services/equipment/types';

export default function EquipmentListItem({ item }: { item: EquipmentResponse }) {
  const { push } = useRouter();
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = EQUIPMENT_COPY[language];
  const subtitle = [
    getEquipmentSubtitle(item),
    `${copy.distance}: ${formatEquipmentDistance(item.totalDistanceMeters, language)} ${copy.distanceUnit}`,
    copy.workouts(item.activityCount),
    item.isDefault ? copy.defaultGear : null,
    item.retiredAt ? copy.retired : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <List.Item
      testID={`equipment-item-${item.id}`}
      title={getEquipmentDisplayName(item, language)}
      titleNumberOfLines={2}
      description={subtitle}
      descriptionNumberOfLines={2}
      left={(props) => <List.Icon {...props} icon={item.type === 'bike' ? 'bike' : 'shoe-sneaker'} />}
      right={(props) => <List.Icon {...props} icon="chevron-right" />}
      onPress={() => push({ pathname: `/${ROUTES.equipment}/[id]`, params: { id: item.id } })}
    />
  );
}
