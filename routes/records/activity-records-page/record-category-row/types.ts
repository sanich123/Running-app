import type { ActivityRecordsCopy } from '../const';
import type { ActivityRecordCategory, ActivityRecordItemResponse } from '@R/runich-api/activity-types';

export interface RecordCategoryRowProps {
  best?: ActivityRecordItemResponse | null;
  category: ActivityRecordCategory;
  copy: ActivityRecordsCopy;
  language: string;
  onSelectCategory: (category: ActivityRecordCategory) => void;
}
