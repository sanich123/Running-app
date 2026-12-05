import type { GroupEventDetails, GroupEventAttendanceStatus } from '@R/services/groups/types';
import type { GroupEventsCopy } from '@Routes/groups/group-events-page/types';

export interface GroupEventAttendancePreviewProps {
  event: Pick<GroupEventDetails, 'attendees' | 'attendanceCounts'>;
  copy: GroupEventsCopy;
  onPress: (status: GroupEventAttendanceStatus) => void;
}
