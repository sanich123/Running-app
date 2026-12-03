import type { ActivityRecordsCopy } from '../const';
import type { ActivityRecordCategory, ActivityRecordCategoryResponse } from '@R/runich-api/activity-types';

export interface RecordCategoryListProps {
  categories: ActivityRecordCategoryResponse[];
  copy: ActivityRecordsCopy;
  language: string;
  onSelectCategory: (category: ActivityRecordCategory) => void;
}
