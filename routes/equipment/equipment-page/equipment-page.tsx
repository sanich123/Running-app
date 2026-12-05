import { ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { ActivityIndicator, Button, Text, useTheme } from 'react-native-paper';
import { LABELS, ROUTES } from '@const/enums';
import { useGetEquipmentQuery } from '@R/services/equipment/equipment';
import { useAppSelector } from '@R/typed-hooks';
import ErrorComponent from '@S/error-component/error-component';
import { EQUIPMENT_COPY } from '../const';
import EquipmentAddMenu from '../equipment-add-menu/equipment-add-menu';
import EquipmentListItem from '../equipment-list-item/equipment-list-item';

export default function EquipmentPage() {
  const { colors } = useTheme();
  const { push } = useRouter();
  const { language } = useAppSelector(({ settings }) => settings);
  const { data: equipment, isLoading, isError, error, refetch } = useGetEquipmentQuery();
  const copy = EQUIPMENT_COPY[language];
  const activeEquipment = equipment?.filter(({ retiredAt }) => !retiredAt) ?? [];
  const shoes = activeEquipment.filter(({ type }) => type === 'shoes');
  const bikes = activeEquipment.filter(({ type }) => type === 'bike');
  const retiredEquipment = equipment?.filter(({ retiredAt }) => Boolean(retiredAt)) ?? [];

  return (
    <>
      <Stack.Screen options={{ title: LABELS[language].equipment, headerRight: () => <EquipmentAddMenu /> }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}>
        {isLoading ? (
          <ActivityIndicator size="large" testID="equipment-list-loading" />
        ) : isError ? (
          <ErrorComponent error={error ?? copy.failedToLoad} refetch={refetch} />
        ) : equipment?.length ? (
          <View style={styles.sections}>
            {shoes.length ? (
              <View style={styles.section}>
                <Text variant="titleSmall" style={[styles.sectionTitle, { color: colors.primary }]}>
                  {copy.shoes}
                </Text>
                {shoes.map((item) => (
                  <EquipmentListItem key={item.id} item={item} />
                ))}
              </View>
            ) : null}
            {bikes.length ? (
              <View style={styles.section}>
                <Text variant="titleSmall" style={[styles.sectionTitle, { color: colors.primary }]}>
                  {copy.bike}
                </Text>
                {bikes.map((item) => (
                  <EquipmentListItem key={item.id} item={item} />
                ))}
              </View>
            ) : null}
            {retiredEquipment.length ? (
              <View style={styles.section}>
                <Text variant="titleSmall" style={[styles.sectionTitle, { color: colors.onSurfaceVariant }]}>
                  {copy.retired}
                </Text>
                {retiredEquipment.map((item) => (
                  <EquipmentListItem key={item.id} item={item} />
                ))}
              </View>
            ) : null}
          </View>
        ) : (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
            <Text variant="titleMedium">{copy.emptyTitle}</Text>
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}>
              {copy.emptyDescription}
            </Text>
            <Button
              mode="contained"
              icon="plus"
              onPress={() =>
                push({ pathname: `/${ROUTES.equipment}/${ROUTES.newEquipment}`, params: { type: 'shoes' } })
              }>
              {copy.addFirst}
            </Button>
          </View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: 12 },
  sections: { gap: 18 },
  section: { gap: 8 },
  sectionTitle: { marginHorizontal: 4 },
  emptyCard: { alignItems: 'center', borderRadius: 16, borderWidth: 1, gap: 12, padding: 24 },
});
