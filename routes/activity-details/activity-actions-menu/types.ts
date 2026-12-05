import type { ActivityRecordCategory, ActivityResponse } from '@R/runich-api/activity-types';

export interface ActivityActionsMenuProps {
  activity: ActivityResponse;
  recordCategory?: ActivityRecordCategory;
}
