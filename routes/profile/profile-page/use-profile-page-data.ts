import { useCallback } from 'react';
import { Platform } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useGetAllActivityMediaByUserIdInfiniteQuery } from '@R/services/activity/activity';
import { useGetFollowersByUserIdQuery, useGetYouFollowUsersByUserIdQuery } from '@R/services/followers/followers';
import { useGetUserProfileByUserIdQuery } from '@R/services/profile/profile';
import { useGetAllTimeStatisticsByUserIdQuery } from '@R/services/statistics/statistics';
import { useAppSelector } from '@R/typed-hooks';

export default function useProfilePageData() {
  const { id: profileIdFromRoute } = useLocalSearchParams();
  const { userId } = useAppSelector(({ auth }) => auth);
  const requestedProfileId = profileIdFromRoute || userId;
  const profileUserId = `${requestedProfileId}`;
  const isOwnProfile = profileUserId === userId;
  const {
    isLoading,
    isSuccess,
    isError,
    data: profile,
    error,
    refetch,
  } = useGetUserProfileByUserIdQuery(profileUserId, { skip: !requestedProfileId });
  const profileResolved = isSuccess && Boolean(profile);
  const canViewProfilePhotos = isOwnProfile || profile?.hideProfilePhotos !== true;
  const canViewFollowLists = isOwnProfile || profile?.hideFollowingList !== true;
  const canViewStatistics = isOwnProfile || profile?.hideActivityStatistics !== true;
  const shouldLoadMedia = profileResolved && canViewProfilePhotos;
  const shouldLoadFollowLists = profileResolved && canViewFollowLists;
  const shouldLoadStatistics = profileResolved && canViewStatistics;

  const mediaQuery = useGetAllActivityMediaByUserIdInfiniteQuery(
    { userId: profileUserId, take: 4 },
    { skip: !shouldLoadMedia },
  );
  const {
    isSuccess: isFollowingSuccess,
    isError: isFollowingError,
    refetch: refetchFollowing,
  } = useGetYouFollowUsersByUserIdQuery(profileUserId, { skip: !shouldLoadFollowLists });
  const {
    isSuccess: isFollowersSuccess,
    isError: isFollowersError,
    refetch: refetchFollowers,
  } = useGetFollowersByUserIdQuery(profileUserId, { skip: !shouldLoadFollowLists });
  useFocusEffect(
    useCallback(() => {
      if (!shouldLoadFollowLists) return;

      void refetchFollowing();
      void refetchFollowers();
    }, [refetchFollowers, refetchFollowing, shouldLoadFollowLists]),
  );
  const statisticsQuery = useGetAllTimeStatisticsByUserIdQuery(
    { userId: profileUserId },
    { skip: !shouldLoadStatistics },
  );
  const hasPendingContentQuery = [
    shouldLoadMedia && !mediaQuery.isSuccess && !mediaQuery.isError,
    shouldLoadFollowLists && !isFollowingSuccess && !isFollowingError,
    shouldLoadFollowLists && !isFollowersSuccess && !isFollowersError,
    shouldLoadStatistics && !statisticsQuery.isSuccess && !statisticsQuery.isError,
  ].some(Boolean);
  const isContentLoading = isLoading || (profileResolved && hasPendingContentQuery);
  const canEditProfile = isOwnProfile && Boolean(userId);

  return {
    profileUserId,
    profile,
    profileError: isError ? (error ?? null) : null,
    refetch,
    isContentLoading,
    isSuccess,
    shouldShowProfilePhotos: !isContentLoading && isSuccess && canViewProfilePhotos,
    shouldShowCommunitySection: canViewFollowLists,
    shouldShowFollowAction: !isOwnProfile && profile?.allowNewFollowers !== false,
    shouldShowStatistics: canViewStatistics,
    shouldShowWatchImport: Platform.OS !== 'web' && canEditProfile,
    shouldShowOwnerTools: canEditProfile,
  };
}
