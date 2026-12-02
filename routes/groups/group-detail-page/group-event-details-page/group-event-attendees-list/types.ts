import type { GroupEventAttendanceStatus, GroupEventDetails } from '@R/services/groups/types';
import type { GroupEventsCopy } from '@Routes/groups/group-events-page/types';

export interface GroupEventAttendeesListProps {
  event: Pick<GroupEventDetails, 'attendees' | 'attendanceCounts'>;
  copy: GroupEventsCopy;
  status?: GroupEventAttendanceStatus;
}
