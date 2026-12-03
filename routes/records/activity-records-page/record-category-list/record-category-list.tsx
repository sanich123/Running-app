import { ScrollView, StyleSheet } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { ACTIVITY_STANDARD_RECORD_CATEGORIES, ACTIVITY_ULTRA_RECORD_CATEGORIES } from '../const';
import RecordCategoryRow from '../record-category-row/record-category-row';
import type { RecordCategoryListProps } from './types';

export default function RecordCategoryList({ categories, copy, language, onSelectCategory }: RecordCategoryListProps) {
  const { colors } = useTheme();
  const recordByCategory = new Map(categories.map(({ id, best }) => [id, best]));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {ACTIVITY_STANDARD_RECORD_CATEGORIES.map((category) => (
        <RecordCategoryRow
          key={category}
          best={recordByCategory.get(category)}
          category={category}
          copy={copy}
          language={language}
          onSelectCategory={onSelectCategory}
        />
      ))}
      <Text variant="titleSmall" style={[styles.sectionTitle, { color: colors.primary }]}>
        {copy.ultra}
      </Text>
      {ACTIVITY_ULTRA_RECORD_CATEGORIES.map((category) => (
        <RecordCategoryRow
          key={category}
          best={recordByCategory.get(category)}
          category={category}
          copy={copy}
          language={language}
          onSelectCategory={onSelectCategory}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 8, padding: 12, paddingBottom: 24 },
  sectionTitle: { marginHorizontal: 8, marginTop: 16 },
});
