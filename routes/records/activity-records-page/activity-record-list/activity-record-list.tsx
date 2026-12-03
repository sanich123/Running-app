import { ScrollView, StyleSheet } from 'react-native';
import { IconButton, List, Text, useTheme } from 'react-native-paper';
import { useSetActivityRecordExclusionMutation } from '@R/services/activity/activity';
import { errorToast } from '@S/error-toast/error-toast';
import { formatActivityRecordDate, formatActivityRecordDuration } from '../utils';
import type { ActivityRecordListProps } from './types';

export default function ActivityRecordList({
  copy,
  failedAnalysisCount,
  isOwner,
  language,
  onOpenActivity,
  onToggleExcluded,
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
      {isOwner ? (
        <List.Item
          testID="records-show-excluded"
          title={showExcluded ? copy.hideExcluded : copy.showExcluded}
          left={(props) => <List.Icon {...props} icon={showExcluded ? 'eye-outline' : 'eye-off-outline'} />}
          onPress={onToggleExcluded}
          style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}
        />
      ) : null}
      {showExcluded ? (
        <Text variant="titleSmall" style={styles.sectionTitle}>
          {copy.excludedTitle}
        </Text>
      ) : null}
      {records.length ? (
        records.map((record) => (
          <List.Item
            key={`${record.activityId}-${record.category}`}
            testID={`activity-record-${record.activityId}`}
            title={`${formatActivityRecordDuration(record.durationMilliseconds)} · ${formatActivityRecordDate(record.date, language)}`}
            description={[record.title, record.locationName].filter(Boolean).join(' · ') || copy.records}
            left={(props) => (
              <List.Icon {...props} icon={record.excludedFromRecords ? 'eye-off-outline' : 'trophy-outline'} />
            )}
            right={() =>
              isOwner ? (
                <IconButton
                  testID={`record-exclusion-${record.activityId}`}
                  accessibilityLabel={record.excludedFromRecords ? copy.restore : copy.exclude}
                  icon={record.excludedFromRecords ? 'restore' : 'eye-off-outline'}
                  disabled={isSavingExclusion}
                  onPress={async () => {
                    try {
                      await setExcluded({
                        activityId: record.activityId,
                        excluded: !record.excludedFromRecords,
                      }).unwrap();
                    } catch (error) {
                      errorToast('', error);
                    }
                  }}
                />
              ) : null
            }
            onPress={() => onOpenActivity(record)}
            style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}
          />
        ))
      ) : (
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {showExcluded ? copy.noExcluded : copy.empty}
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 8, padding: 12, paddingBottom: 24 },
  row: { borderColor: 'transparent', borderRadius: 12, borderWidth: 1 },
  sectionTitle: { marginHorizontal: 8, marginTop: 16 },
});
