import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { SegmentedButtons } from 'react-native-paper';
import EmptyState from '@S/empty-state/empty-state';
import { GROUP_DETAIL_TABS } from './const';
import GroupDistanceList from './group-distance-list/group-distance-list';
import GroupEventsTab from './group-events-tab/group-events-tab';
import GroupPostsList from './group-posts-list/group-posts-list';
import useGroupDetailTabContent from './use-group-detail-tab-content';
import type { GroupDetailScrollHandlerRef } from '../types';
import type { GroupDetailTabContentProps } from './types';

export default function GroupDetailTabContent({ group, isActiveMember, scrollHandlerRef }: GroupDetailTabContentProps) {
  const localScrollHandler = useRef<GroupDetailScrollHandlerRef['current']>(null);
  const activeScrollHandlerRef = scrollHandlerRef ?? localScrollHandler;
  const { copy, selectedTab, selectTab } = useGroupDetailTabContent();

  return !isActiveMember ? (
    <View style={styles.accessGate} testID="group-detail-access-gate">
      <EmptyState
        icon="lock-outline"
        title={
          group.currentMembership?.status === 'pending'
            ? copy.groupContentApprovalPending
            : copy.groupContentMembersOnly
        }
      />
    </View>
  ) : (
    <View style={styles.content}>
      <SegmentedButtons
        value={selectedTab}
        onValueChange={selectTab}
        buttons={GROUP_DETAIL_TABS.map(({ value, icon, copyKey }) => ({
          value,
          icon,
          accessibilityLabel: copy[copyKey],
          showSelectedCheck: false,
        }))}
      />
      {selectedTab === 'distance' ? (
        <GroupDistanceList group={group} scrollHandlerRef={activeScrollHandlerRef} />
      ) : selectedTab === 'posts' ? (
        <GroupPostsList group={group} scrollHandlerRef={activeScrollHandlerRef} />
      ) : (
        <GroupEventsTab group={group} isPreview scrollHandlerRef={activeScrollHandlerRef} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  accessGate: { flex: 1, justifyContent: 'center' },
  content: { gap: 12 },
});
