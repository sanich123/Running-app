import { useState } from 'react';
import { FlatList, Platform, RefreshControl, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Button, IconButton, Menu, Text, useTheme } from 'react-native-paper';
import { ROUTES } from '@const/enums';
import {
  useGetEquipmentActivitiesInfiniteQuery,
  useGetEquipmentByIdQuery,
  useUpdateEquipmentMutation,
} from '@R/services/equipment/equipment';
import { useAppSelector } from '@R/typed-hooks';
import ConfirmDialog from '@S/confirm-dialog/confirm-dialog';
import ErrorComponent from '@S/error-component/error-component';
import { errorToast } from '@S/error-toast/error-toast';
import { IOS_HEADER_ITEM_WIDTH_PROPS } from '@S/header-toolbar-const';
import { EQUIPMENT_COPY } from '../const';
import EquipmentActivityItem from '../equipment-activity-item/equipment-activity-item';
import EquipmentSummaryCard from '../equipment-summary-card/equipment-summary-card';
import { getEquipmentDisplayName } from '../utils';

export default function EquipmentDetailPage() {
  const { colors } = useTheme();
  const { push } = useRouter();
  const { id: idParam } = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(idParam) ? idParam[0] : idParam;
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = EQUIPMENT_COPY[language];
  const {
    data: equipment,
    isLoading: isEquipmentLoading,
    isError: isEquipmentError,
    error: equipmentError,
    refetch: refetchEquipment,
  } = useGetEquipmentByIdQuery(id ?? '', { skip: !id });
  const {
    data: activityPages,
    isLoading: isActivitiesLoading,
    isError: isActivitiesError,
    error: activitiesError,
    refetch: refetchActivities,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetching,
  } = useGetEquipmentActivitiesInfiniteQuery(id ?? '', { skip: !id });
  const [updateEquipment, { isLoading: isUpdating }] = useUpdateEquipmentMutation();
  const [isRetireDialogVisible, setIsRetireDialogVisible] = useState(false);
  const [isActionsMenuVisible, setIsActionsMenuVisible] = useState(false);
  const activities = activityPages?.pages.flatMap(({ activities: pageActivities }) => pageActivities) ?? [];

  if (isEquipmentLoading) return <ActivityIndicator size="large" style={styles.centered} />;
  if (isEquipmentError) return <ErrorComponent error={equipmentError} refetch={refetchEquipment} />;
  if (!equipment) return <ErrorComponent error={{ status: 'CUSTOM_ERROR', error: copy.failedToLoad }} />;

  const equipmentName = getEquipmentDisplayName(equipment, language);
  const editEquipment = () =>
    push({
      pathname: `/${ROUTES.equipment}/${ROUTES.newEquipment}`,
      params: { id: equipment.id, type: equipment.type },
    });

  const setRetired = async (retired: boolean) => {
    try {
      await updateEquipment({ id: equipment.id, body: { isRetired: retired } }).unwrap();
      setIsRetireDialogVisible(false);
    } catch (error) {
      errorToast(copy.failedToUpdate, error);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: equipmentName,
          headerRight:
            Platform.OS !== 'ios'
              ? () => (
                  <Menu
                    visible={isActionsMenuVisible}
                    onDismiss={() => setIsActionsMenuVisible(false)}
                    anchorPosition="bottom"
                    statusBarHeight={0}
                    anchor={
                      <IconButton
                        icon="dots-vertical"
                        accessibilityLabel={copy.actions}
                        testID="equipment-actions-menu-trigger"
                        onPress={() => setIsActionsMenuVisible(true)}
                      />
                    }>
                    <Menu.Item
                      leadingIcon="pencil"
                      title={copy.edit}
                      testID="equipment-edit-menu-item"
                      onPress={() => {
                        setIsActionsMenuVisible(false);
                        editEquipment();
                      }}
                    />
                    <Menu.Item
                      leadingIcon={equipment.retiredAt ? 'restore' : 'archive'}
                      title={equipment.retiredAt ? copy.restore : copy.retire}
                      disabled={isUpdating}
                      testID="equipment-retire-menu-item"
                      onPress={() => {
                        setIsActionsMenuVisible(false);
                        if (equipment.retiredAt) void setRetired(false);
                        else setIsRetireDialogVisible(true);
                      }}
                    />
                  </Menu>
                )
              : undefined,
        }}>
        {Platform.OS === 'ios' ? (
          <Stack.Toolbar placement="right">
            <Stack.Toolbar.Menu
              {...IOS_HEADER_ITEM_WIDTH_PROPS}
              icon="ellipsis"
              accessibilityLabel={copy.actions}
              tintColor={colors.onSurface}>
              <Stack.Toolbar.MenuAction icon="pencil" onPress={editEquipment}>
                {copy.edit}
              </Stack.Toolbar.MenuAction>
              <Stack.Toolbar.MenuAction
                icon={equipment.retiredAt ? 'arrow.uturn.backward' : 'archivebox'}
                disabled={isUpdating}
                onPress={() => {
                  if (equipment.retiredAt) void setRetired(false);
                  else setIsRetireDialogVisible(true);
                }}>
                {equipment.retiredAt ? copy.restore : copy.retire}
              </Stack.Toolbar.MenuAction>
            </Stack.Toolbar.Menu>
          </Stack.Toolbar>
        ) : null}
      </Stack.Screen>
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.listContent}
        data={activities}
        keyExtractor={({ id: activityId }) => activityId}
        renderItem={({ item }) => <EquipmentActivityItem activity={item} />}
        ListHeaderComponent={
          <>
            <EquipmentSummaryCard
              equipment={equipment}
              language={language}
              isUpdating={isUpdating}
              showActions={false}
              onEdit={editEquipment}
              onRetire={() => setIsRetireDialogVisible(true)}
              onRestore={() => void setRetired(false)}
            />
            <Text variant="titleMedium" style={styles.historyTitle}>
              {copy.history}
            </Text>
            <View>
              {isActivitiesError ? <ErrorComponent error={activitiesError} refetch={refetchActivities} /> : null}
            </View>
          </>
        }
        ListEmptyComponent={
          isActivitiesLoading ? (
            <ActivityIndicator size="small" style={styles.emptyState} />
          ) : isActivitiesError ? (
            <View />
          ) : (
            <Text variant="bodyMedium" style={[styles.emptyState, { color: colors.onSurfaceVariant }]}>
              {copy.noHistory}
            </Text>
          )
        }
        ListFooterComponent={
          hasNextPage ? (
            <Button
              mode="text"
              loading={isFetchingNextPage}
              disabled={isFetchingNextPage}
              onPress={() => void fetchNextPage()}>
              {language === 'russian' ? 'Показать ещё' : 'Load more'}
            </Button>
          ) : (
            <View />
          )
        }
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isActivitiesLoading}
            onRefresh={() => void Promise.all([refetchEquipment(), refetchActivities()])}
          />
        }
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
      />
      <ConfirmDialog
        visible={isRetireDialogVisible}
        title={copy.retireConfirmTitle}
        message={copy.retireConfirmMessage}
        confirmText={copy.retire}
        cancelText={copy.cancel}
        destructive
        loading={isUpdating}
        onDismiss={() => setIsRetireDialogVisible(false)}
        onConfirm={() => setRetired(true)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center' },
  listContent: { flexGrow: 1, gap: 14, padding: 12 },
  historyTitle: { paddingHorizontal: 4, paddingTop: 6 },
  emptyState: { padding: 24, textAlign: 'center' },
});
