import { fireEvent, screen } from '@testing-library/react-native';
import { LANGUAGES } from '@const/enums';
import { GROUPS_COPY } from '@Routes/groups/const';
import { TEST_URLS } from '@T/mocks/const';
import { renderWithProviders } from '@T/utils/test-utils';
import GroupEventAttendancePreview from './group-event-attendance-preview';

const event = {
  attendees: Array.from({ length: 12 }, (_, index) => ({
    userId: `user-${index + 1}`,
    status: 'going' as const,
    profile: {
      name: `Runner${index + 1}`,
      surname: 'Test',
      profilePhoto: index === 0 ? TEST_URLS.avatar : null,
    },
  })),
  attendanceCounts: { going: 12, maybe: 0, not_going: 0 },
};

describe('GroupEventAttendancePreview', () => {
  it('shows up to ten avatars, an overflow action, and opens the complete status list', async () => {
    const onPress = jest.fn();
    const copy = GROUPS_COPY[LANGUAGES.english];
    await renderWithProviders(<GroupEventAttendancePreview event={event} copy={copy} onPress={onPress} />);

    expect(screen.getByText(`${copy.eventGoingSection} · 12`)).toBeOnTheScreen();
    expect(screen.getByTestId('group-event-attendee-image-user-1').props.source).toEqual({ uri: TEST_URLS.avatar });
    expect(screen.getByTestId('group-event-attendee-avatar-user-10')).toBeOnTheScreen();
    expect(screen.queryByTestId('group-event-attendee-avatar-user-11')).toBeNull();

    fireEvent.press(screen.getByTestId('group-event-attendee-more-going'));
    expect(onPress).toHaveBeenCalledWith('going');
  });
});
