import type { ActivityRecordCategory, ActivityRecordItemResponse } from '@R/runich-api/activity-types';

export interface RecordCategoryRowProps {
  best?: ActivityRecordItemResponse | null;
  category: ActivityRecordCategory;
  language: string;
  onSelectCategory: (category: ActivityRecordCategory) => void;
}
