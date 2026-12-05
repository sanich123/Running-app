import { ScrollView, StyleSheet, View } from 'react-native';
import { List, Text, TouchableRipple, useTheme } from 'react-native-paper';
import { useSetActivityRecordExclusionMutation } from '@R/services/activity/activity';
import EmptyState from '@S/empty-state/empty-state';
import { errorToast } from '@S/error-toast/error-toast';
import ContentActionsMenu from '@S/moderation/content-actions-menu/content-actions-menu';
import { ACTIVITY_RECORD_PODIUM_COLORS } from '../const';
import { formatActivityRecordDate, formatActivityRecordDuration, formatActivityRecordRank } from '../utils';
import type { ActivityRecordListProps } from './types';

export default function ActivityRecordList({
  copy,
  failedAnalysisCount,
  isOwner,
  language,
  onOpenActivity,
  pendingAnalysisCount,
  records,
  showExcluded,
}: ActivityRecordListProps) {
  const { colors } = useTheme();
  const [setExcluded, { isLoading: isSavingExclusion }] = useSetActivityRecordExclusionMutation();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {pendingAnalysisCount ? (
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          {copy.processing.replace('{count}', String(pendingAnalysisCount))}
        </Text>
      ) : null}
      {failedAnalysisCount ? (
        <Text variant="bodySmall" style={{ color: colors.error }}>
          {copy.failed}
        </Text>
      ) : null}
      {showExcluded ? (
        <Text variant="titleSmall" style={styles.sectionTitle}>
          {copy.excludedTitle}
        </Text>
      ) : null}
      {records.length ? (
        records.map((record) => {
          const recordRank = record.excludedFromRecords
            ? null
            : records.findIndex(
                (candidate) =>
                  !candidate.excludedFromRecords && candidate.durationMilliseconds === record.durationMilliseconds,
              ) + 1;
          const rankDescription =
            recordRank === null ? null : copy.place.replace('{rank}', formatActivityRecordRank(recordRank, language));
          return (
            <View
              key={`${record.activityId}-${record.category}`}
              style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
              <TouchableRipple
                testID={`activity-record-${record.activityId}`}
                accessibilityRole="button"
                onPress={() => onOpenActivity(record)}
                style={styles.openActivity}>
                <>
                  <View style={styles.recordIcon}>
                    <List.Icon
                      icon={
                        record.excludedFromRecords
                          ? 'eye-off-outline'
                          : recordRank !== null && recordRank <= 3
                            ? 'trophy'
                            : 'trophy-outline'
                      }
                      color={
                        record.excludedFromRecords
                          ? colors.onSurfaceVariant
                          : recordRank !== null && recordRank <= 3
                            ? ACTIVITY_RECORD_PODIUM_COLORS[recordRank - 1]
                            : colors.onSurfaceVariant
                      }
                    />
                  </View>
                  <View style={styles.copy}>
                    <Text variant="titleMedium" numberOfLines={1}>
                      {`${formatActivityRecordDuration(record.durationMilliseconds)} · ${formatActivityRecordDate(record.date, language)}`}
                    </Text>
                    <Text variant="bodyMedium" numberOfLines={2} style={{ color: colors.onSurfaceVariant }}>
                      {[rankDescription, record.title, record.locationName].filter(Boolean).join(' · ') || copy.records}
                    </Text>
                  </View>
                </>
              </TouchableRipple>
              {isOwner ? (
                <View style={styles.menu}>
                  <ContentActionsMenu
                    accessibilityLabel={copy.activityActions}
                    testID={`record-actions-menu-${record.activityId}`}
                    showReport={false}
                    additionalActions={[
                      {
                        label: record.excludedFromRecords ? copy.restore : copy.exclude,
                        testID: `record-exclusion-${record.activityId}`,
                        leadingIcon: record.excludedFromRecords ? 'restore' : 'eye-off-outline',
                        systemImage: record.excludedFromRecords ? 'arrow.uturn.backward' : 'eye.slash',
                        disabled: isSavingExclusion,
                        onPress: async () => {
                          try {
                            await setExcluded({
                              activityId: record.activityId,
                              excluded: !record.excludedFromRecords,
                            }).unwrap();
                          } catch (error) {
                            errorToast('', error);
                          }
                        },
                      },
                    ]}
                  />
                </View>
              ) : null}
            </View>
          );
        })
      ) : (
        <EmptyState
          icon={showExcluded ? 'eye-off-outline' : 'run-fast'}
          title={showExcluded ? copy.noExcluded : copy.empty}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 8, padding: 12, paddingBottom: 24 },
  row: { alignItems: 'center', borderColor: 'transparent', borderRadius: 12, borderWidth: 1, flexDirection: 'row' },
  openActivity: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: 8, minWidth: 0, paddingVertical: 12 },
  recordIcon: { alignItems: 'center', justifyContent: 'center', width: 48 },
  copy: { flex: 1, gap: 2, minWidth: 0 },
  menu: { marginRight: 4 },
  sectionTitle: { marginHorizontal: 8, marginTop: 16 },
});
