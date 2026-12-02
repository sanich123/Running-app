import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import UserListItem from '@S/user-list-item/user-list-item';
import type { GroupEventAttendeesListProps } from './types';
import type { GroupEventAttendanceStatus } from '@R/services/groups/types';

export default function GroupEventAttendeesList({ event, copy, status: selectedStatus }: GroupEventAttendeesListProps) {
  const sections: { status: GroupEventAttendanceStatus; title: string }[] = [
    { status: 'going', title: copy.eventGoingSection },
    { status: 'maybe', title: copy.eventMaybeSection },
    { status: 'not_going', title: copy.eventNotGoingSection },
  ];

  return (
    <View testID="group-event-attendees-list" style={styles.list}>
      {sections
        .filter(({ status }) => !selectedStatus || selectedStatus === status)
        .map(({ status, title }) => {
          const attendees = event.attendees.filter((attendee) => attendee.status === status);
          if (!attendees.length) return null;
          return (
            <View key={status} style={styles.section}>
              <Text variant="titleSmall" style={styles.heading}>
                {title} · {event.attendanceCounts[status]}
              </Text>
              {attendees.map(({ userId, profile }) => {
                const name = [profile?.name, profile?.surname].filter(Boolean).join(' ').trim();
                return (
                  <UserListItem
                    key={userId}
                    name={name || copy.eventUnknownMember}
                    profilePhoto={profile?.profilePhoto}
                    userId={userId}
                    allowNewFollowers={false}
                  />
                );
              })}
            </View>
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  section: { gap: 4 },
  heading: { fontWeight: '700' },
});
