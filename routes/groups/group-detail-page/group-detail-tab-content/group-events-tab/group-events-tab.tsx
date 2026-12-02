import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Button, Text } from 'react-native-paper';
import ErrorComponent from '@S/error-component/error-component';
import GroupEventsHeader from '../../../group-events-page/group-events-header/group-events-header';
import GroupEventsList from '../../../group-events-page/group-events-list/group-events-list';
import useGroupEventsTab from './use-group-events-tab';
import type { GroupDetailScrollHandlerRef } from '../../types';
import type { GroupDetails } from '@R/services/groups/types';

export default function GroupEventsTab({
  group,
  isPreview = false,
  scrollHandlerRef,
}: {
  group: GroupDetails;
  isPreview?: boolean;
  scrollHandlerRef?: GroupDetailScrollHandlerRef;
}) {
  const router = useRouter();
  const { id, name } = group;
  const {
    canSeeEvents,
    copy,
    error,
    events,
    isError,
    isFetchingNextPage,
    isLoading,
    locale,
    onScroll,
    period,
    refetch,
    setPeriod,
  } = useGroupEventsTab(group);
  const { loadError } = copy;
  useEffect(() => {
    if (!isPreview || !scrollHandlerRef) return;
    scrollHandlerRef.current = onScroll;
    return () => {
      if (scrollHandlerRef.current === onScroll) scrollHandlerRef.current = null;
    };
  }, [isPreview, onScroll, scrollHandlerRef]);

  const content = (
    <>
      {isPreview ? (
        <View style={styles.eventsHeader}>
          <Text variant="titleMedium" style={styles.eventsTitle}>
            {copy.events}
          </Text>
          <Button mode="text" compact onPress={() => router.push(`/groups/${id}/events` as never)}>
            {copy.allEvents}
          </Button>
        </View>
      ) : (
        <GroupEventsHeader groupName={name} period={period} onPeriodChange={setPeriod} copy={copy} showTitle={false} />
      )}
      {isError ? (
        <ErrorComponent error={error ?? new Error(loadError)} refetch={refetch} />
      ) : (
        <GroupEventsList
          groupId={id}
          period={period}
          canSeeEvents={canSeeEvents}
          copy={copy}
          locale={locale}
          events={isPreview ? events.slice(0, 3) : events}
          isLoading={isLoading}
        />
      )}
      {!isPreview && isFetchingNextPage ? <ActivityIndicator style={styles.nextPageLoader} /> : null}
    </>
  );
  return isPreview ? (
    <View testID="group-detail-list" style={styles.listContent}>
      {content}
    </View>
  ) : (
    <ScrollView contentContainerStyle={styles.listContent} onScroll={onScroll} scrollEventThrottle={200}>
      {content}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  listContent: { gap: 10 },
  eventsHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', minHeight: 40 },
  eventsTitle: { fontWeight: '700' },
  nextPageLoader: { marginVertical: 12 },
});
