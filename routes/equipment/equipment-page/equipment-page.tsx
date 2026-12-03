import { ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { ActivityIndicator, Button, Divider, List, Text, useTheme } from 'react-native-paper';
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
          <View style={[styles.listCard, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
            {activeEquipment.filter(({ type }) => type === 'shoes').length ? (
              <>
                <List.Subheader>{copy.shoes}</List.Subheader>
                {activeEquipment
                  .filter(({ type }) => type === 'shoes')
                  .map((item) => (
                    <EquipmentListItem key={item.id} item={item} />
                  ))}
              </>
            ) : null}
            {activeEquipment.filter(({ type }) => type === 'bike').length ? (
              <>
                {activeEquipment.some(({ type }) => type === 'shoes') ? <Divider /> : null}
                <List.Subheader>{copy.bike}</List.Subheader>
                {activeEquipment
                  .filter(({ type }) => type === 'bike')
                  .map((item) => (
                    <EquipmentListItem key={item.id} item={item} />
                  ))}
              </>
            ) : null}
            {retiredEquipment.length ? (
              <>
                {activeEquipment.length ? <Divider /> : null}
                <List.Subheader>{copy.retired}</List.Subheader>
                {retiredEquipment.map((item) => (
                  <EquipmentListItem key={item.id} item={item} />
                ))}
              </>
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
  content: { flexGrow: 1, gap: 12, padding: 12 },
  listCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', paddingBottom: 8 },
  emptyCard: { alignItems: 'center', borderRadius: 16, borderWidth: 1, gap: 12, padding: 24 },
});
