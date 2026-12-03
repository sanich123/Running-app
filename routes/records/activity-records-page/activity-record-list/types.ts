import type { ActivityRecordsCopy } from '../const';
import type { ActivityRecordItemResponse } from '@R/runich-api/activity-types';

export interface ActivityRecordListProps {
  copy: ActivityRecordsCopy;
  failedAnalysisCount: number;
  isOwner: boolean;
  language: string;
  onOpenActivity: (record: ActivityRecordItemResponse) => void;
  onToggleExcluded: () => void;
  pendingAnalysisCount: number;
  records: ActivityRecordItemResponse[];
  showExcluded: boolean;
}
