import { useGetGroupsQuery } from '@R/services/groups/groups';
import { useAppSelector } from '@R/typed-hooks';
import useFocusedAppPolling from '@U/hooks/use-focused-app-polling';
import { GROUPS_COPY } from '../../const';
import type { GroupsQuery } from '@R/services/groups/types';

export default function useGroupsList(filters: GroupsQuery) {
  const { scope, search, sport } = filters;
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = GROUPS_COPY[language];
  const { currentData: groups = [], isLoading, isError, error, refetch } = useGetGroupsQuery(filters);
  const visibleGroups =
    scope === 'mine'
      ? groups.filter(({ currentMembership, isOwner }) => isOwner || currentMembership?.status === 'active')
      : groups;

  useFocusedAppPolling(
    groups.some(({ photoPending }) => photoPending),
    8000,
    () => void refetch(),
  );

  return {
    copy,
    error,
    hasFilter: Boolean(search || sport),
    isError,
    isLoading,
    refetch,
    visibleGroups,
  };
}
