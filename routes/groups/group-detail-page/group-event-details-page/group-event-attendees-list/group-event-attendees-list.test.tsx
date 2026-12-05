import { screen } from '@testing-library/react-native';
import { LANGUAGES } from '@const/enums';
import { GROUPS_COPY } from '@Routes/groups/const';
import { renderWithProviders } from '@T/utils/test-utils';
import GroupEventAttendeesList from './group-event-attendees-list';

describe('GroupEventAttendeesList', () => {
  it('groups event members by attendance and uses a fallback for missing profiles', async () => {
    await renderWithProviders(
      <GroupEventAttendeesList
        copy={GROUPS_COPY[LANGUAGES.english]}
        event={{
          attendees: [
            {
              userId: 'member-1',
              status: 'going',
              profile: { name: 'Sam', surname: 'Runner', profilePhoto: null },
            },
            { userId: 'member-2', status: 'maybe', profile: null },
          ],
          attendanceCounts: { going: 1, maybe: 1, not_going: 0 },
        }}
      />,
    );

    expect(screen.getByText(`${GROUPS_COPY[LANGUAGES.english].eventGoingSection} · 1`)).toBeOnTheScreen();
    expect(screen.getByText('Sam Runner')).toBeOnTheScreen();
    expect(screen.getByText(`${GROUPS_COPY[LANGUAGES.english].eventMaybeSection} · 1`)).toBeOnTheScreen();
    expect(screen.getByText(GROUPS_COPY[LANGUAGES.english].eventUnknownMember)).toBeOnTheScreen();
    expect(screen.queryByText(`${GROUPS_COPY[LANGUAGES.english].eventNotGoingSection} · 0`)).toBeNull();
  });
});
