import { StyleSheet } from 'react-native';
import { List, useTheme } from 'react-native-paper';
import { getActivityRecordCategoryLabel } from '../const';
import { formatActivityRecordDate, formatActivityRecordDuration } from '../utils';
import type { RecordCategoryRowProps } from './types';

export default function RecordCategoryRow({
  best,
  category,
  copy,
  language,
  onSelectCategory,
}: RecordCategoryRowProps) {
  const { colors } = useTheme();
  const description = best
    ? `${formatActivityRecordDuration(best.durationMilliseconds)} · ${formatActivityRecordDate(best.date, language)}`
    : copy.noRecord;

  return (
    <List.Item
      testID={`record-category-${category}`}
      title={getActivityRecordCategoryLabel(category, language)}
      description={description}
      left={(props) => <List.Icon {...props} icon="trophy-outline" />}
      right={(props) => <List.Icon {...props} icon="chevron-right" />}
      onPress={() => onSelectCategory(category)}
      style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}
    />
  );
}

const styles = StyleSheet.create({
  row: { borderColor: 'transparent', borderRadius: 12, borderWidth: 1 },
});
