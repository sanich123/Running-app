import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';
import ErrorComponent from '@S/error-component/error-component';
import GroupPostCard from '../group-post-card/group-post-card';
import useGroupPostsList from './use-group-posts-list';
import type { GroupDetailScrollHandlerRef } from '../../types';
import type { GroupDetails } from '@R/services/groups/types';

export default function GroupPostsList({
  group,
  scrollHandlerRef,
}: {
  group: GroupDetails;
  scrollHandlerRef?: GroupDetailScrollHandlerRef;
}) {
  const { canSeePosts, copy, error, isError, isFetching, isFetchingNextPage, isLoading, onScroll, posts, refetch } =
    useGroupPostsList(group);
  const { postsLoadError, noPosts } = copy;
  useEffect(() => {
    if (!scrollHandlerRef) return;
    scrollHandlerRef.current = onScroll;
    return () => {
      if (scrollHandlerRef.current === onScroll) scrollHandlerRef.current = null;
    };
  }, [onScroll, scrollHandlerRef]);

  return canSeePosts ? (
    <View testID="group-detail-list" style={styles.listContent}>
      {isLoading ? (
        <ActivityIndicator />
      ) : isError ? (
        <ErrorComponent error={error ?? new Error(postsLoadError)} refetch={refetch} />
      ) : posts.length ? (
        posts.map(({ id, ...post }) => (
          <GroupPostCard
            key={id}
            post={{ id, ...post }}
            onRefreshStatus={() => void refetch()}
            isRefreshingStatus={isFetching}
          />
        ))
      ) : (
        <Text variant="bodyMedium" style={styles.emptyText}>
          {noPosts}
        </Text>
      )}
      {isFetchingNextPage ? <ActivityIndicator style={styles.nextPageLoader} /> : null}
    </View>
  ) : (
    <View />
  );
}

const styles = StyleSheet.create({
  listContent: { gap: 12 },
  emptyText: { alignSelf: 'center', flex: 1, marginTop: 12, textAlign: 'center', textAlignVertical: 'center' },
  nextPageLoader: { marginVertical: 12 },
});
