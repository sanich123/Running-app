import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons/static';
import { useRouter } from 'expo-router';
import { List, useTheme } from 'react-native-paper';
import { ROUTES } from '@const/enums';
import { useAppSelector } from '@R/typed-hooks';
import { EQUIPMENT_COPY } from '../const';
import { formatEquipmentDistance } from '../utils';
import type { EquipmentActivity } from '@R/services/equipment/types';

export default function EquipmentActivityItem({ activity }: { activity: EquipmentActivity }) {
  const { colors } = useTheme();
  const { push } = useRouter();
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = EQUIPMENT_COPY[language];
  const activityDate = new Date(activity.date).toLocaleDateString(language === 'russian' ? 'ru-RU' : 'en-US');

  return (
    <List.Item
      testID={`equipment-activity-${activity.id}`}
      title={activity.title || activity.sport}
      titleNumberOfLines={1}
      description={`${activityDate} · ${formatEquipmentDistance(activity.distance, language)} ${copy.distanceUnit}`}
      left={(props) => (
        <MaterialDesignIcons
          name={activity.sport === 'bike' || activity.sport === 'ride' ? 'bike' : 'shoe-sneaker'}
          size={24}
          color={props.color}
          style={props.style}
        />
      )}
      right={(props) => <List.Icon {...props} icon="chevron-right" />}
      onPress={() => push({ pathname: `/${ROUTES.activity}/[id]`, params: { id: activity.id } })}
      style={{ backgroundColor: colors.surface, borderColor: colors.outlineVariant, borderRadius: 14, borderWidth: 1 }}
    />
  );
}
