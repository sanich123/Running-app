import { Pressable, StyleSheet, View } from 'react-native';
import { Avatar, Text, useTheme } from 'react-native-paper';
import UserAvatar from '@S/avatar/user-avatar/user-avatar';
import { MAX_EVENT_ATTENDEE_AVATARS } from './const';
import type { GroupEventAttendancePreviewProps } from './types';
import type { GroupEventAttendanceStatus } from '@R/services/groups/types';

export default function GroupEventAttendancePreview({ event, copy, onPress }: GroupEventAttendancePreviewProps) {
  const { colors } = useTheme();
  const sections: { status: GroupEventAttendanceStatus; title: string }[] = [
    { status: 'going', title: copy.eventGoingSection },
    { status: 'maybe', title: copy.eventMaybeSection },
    { status: 'not_going', title: copy.eventNotGoingSection },
  ];

  return (
    <View testID="group-event-attendance-preview" style={styles.preview}>
      {sections.map(({ status, title }) => {
        const attendees = event.attendees.filter((attendee) => attendee.status === status);
        if (!attendees.length) return null;
        const visibleAttendees = attendees.slice(0, MAX_EVENT_ATTENDEE_AVATARS);
        const overflowCount = attendees.length - visibleAttendees.length;

        return (
          <View key={status} style={styles.section}>
            <Text variant="titleSmall" style={styles.heading}>
              {title} · {event.attendanceCounts[status]}
            </Text>
            <View style={styles.avatars}>
              {visibleAttendees.map(({ userId, profile }) => {
                const name =
                  [profile?.name, profile?.surname].filter(Boolean).join(' ').trim() || copy.eventUnknownMember;
                return (
                  <Pressable
                    key={userId}
                    accessibilityRole="button"
                    accessibilityLabel={`${title}: ${name}`}
                    testID={`group-event-attendee-avatar-${userId}`}
                    onPress={() => onPress(status)}>
                    {profile?.profilePhoto ? (
                      <UserAvatar
                        testID={`group-event-attendee-image-${userId}`}
                        size={42}
                        profilePhoto={profile.profilePhoto}
                        name={profile.name}
                        surname={profile.surname}
                        cachePolicy="memory-disk"
                        recyclingKey={userId}
                        transition={0}
                      />
                    ) : (
                      <Avatar.Text
                        size={42}
                        label={name.slice(0, 1).toLocaleUpperCase()}
                        style={{ backgroundColor: colors.primary }}
                        color={colors.onPrimary}
                      />
                    )}
                  </Pressable>
                );
              })}
              {overflowCount ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${title} · ${event.attendanceCounts[status]}`}
                  testID={`group-event-attendee-more-${status}`}
                  onPress={() => onPress(status)}>
                  <Avatar.Text
                    size={42}
                    label={`+${overflowCount}`}
                    style={{ backgroundColor: colors.surfaceVariant }}
                    color={colors.onSurfaceVariant}
                  />
                </Pressable>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { gap: 12 },
  section: { gap: 6 },
  heading: { fontWeight: '700' },
  avatars: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
