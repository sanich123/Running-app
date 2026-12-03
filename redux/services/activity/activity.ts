import { Methods, Routes, Tags } from '@R/runich-api/const';
import { createSearchParams } from '@R/runich-api/create-search-params';
import { runichApi } from '@R/runich-api/runich-api';
import { HOME_FEED, HOME_FEED_DONE_CURSOR } from '@Routes/home-page/const';
import type {
  ActivityToSend,
  ActivityUpdateRequest,
  AppendActivityMediaRequest,
  DeleteActivityMediaRequest,
  GetActivityLocationsRequest,
  GetActivitiesByIdsRequest,
  GetActivitiesWithRoutesRequest,
  GetActivityMediaRequest,
  GetActivityRecordsRequest,
  WatchWorkoutsImportRequest,
  WatchWorkoutSyncCandidatesRequest,
  SetActivityFavoriteRequest,
  SetActivityRecordExclusionRequest,
  ActivityRouteNormalizationRequest,
  ActivityNavigationInstructionsRequest,
  ActivityNavigationInstructionsResponse,
  UploadRawActivityLocationsRequest,
} from './types';
import type {
  ActivitiesResponse,
  ActivitiesWithRoutesResponse,
  ActivityListItemResponse,
  ActivityMutationResponse,
  ActivityMediaMutationResponse,
  ActivityLocationsResponse,
  ActivityChartDataResponse,
  ActivityMediaResponse,
  ActivityMigrationJobResponse,
  ActivityResponse,
  ActivityFavoriteMutationResponse,
  HomeActivityFeedsResponse,
  WatchWorkoutBatchImportResponse,
  WatchWorkoutSyncCandidatesResponse,
  ActivityRecordsResponse,
  ActivityRouteNormalizationResponse,
} from '@R/runich-api/activity-types';
import type { HomeFeed } from '@Routes/home-page/const';

const HOME_FEEDS = [HOME_FEED.my, HOME_FEED.followers, HOME_FEED.favorites] as const;
type HomeFeedCursors = Record<HomeFeed, string>;

const ACTIVITY_PAGE_SIZE = 20;

export const activityApi = runichApi.injectEndpoints({
  overrideExisting: true,
  endpoints: ({ query, mutation, infiniteQuery }) => ({
    getFavoriteActivities: infiniteQuery<ActivitiesResponse, void, string>({
      infiniteQueryOptions: {
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
      },
      query: ({ pageParam }) =>
        `/${Routes.activity}/${Routes.favorites}` +
        createSearchParams({ take: ACTIVITY_PAGE_SIZE, cursor: pageParam || undefined }),
      providesTags: [Tags.activities],
    }),
    getActivitiesWithRoutes: infiniteQuery<ActivitiesWithRoutesResponse, GetActivitiesWithRoutesRequest, string>({
      infiniteQueryOptions: {
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
      },
      query: ({ queryArg, pageParam }) =>
        `/${Routes.activity}/${Routes.withRoutes}${createSearchParams({
          ...queryArg,
          take: ACTIVITY_PAGE_SIZE,
          cursor: pageParam || undefined,
        })}`,
      providesTags: [Tags.activities],
    }),
    getHomeActivityFeeds: infiniteQuery<HomeActivityFeedsResponse, void, HomeFeedCursors | null>({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => {
          if (!HOME_FEEDS.some((feed) => lastPage[feed].hasMore)) return undefined;

          return Object.fromEntries(
            HOME_FEEDS.map((feed) => [
              feed,
              lastPage[feed].hasMore ? (lastPage[feed].nextCursor ?? HOME_FEED_DONE_CURSOR) : HOME_FEED_DONE_CURSOR,
            ]),
          ) as HomeFeedCursors;
        },
      },
      query: ({ pageParam }) =>
        `/activity/home${createSearchParams({
          take: ACTIVITY_PAGE_SIZE,
          myCursor: pageParam?.my,
          followersCursor: pageParam?.followers,
          favoritesCursor: pageParam?.favorites,
        })}`,
      providesTags: [Tags.activities],
    }),
    getAllActivityMediaByUserId: infiniteQuery<ActivityMediaResponse, GetActivityMediaRequest, string>({
      infiniteQueryOptions: {
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
      },
      query: ({ queryArg: { userId, take }, pageParam }) =>
        `/activity/${userId}/media${createSearchParams({ take, cursor: pageParam || undefined })}`,
      providesTags: [Tags.activities],
    }),
    getActivityByActivityId: query<ActivityResponse | null, { activityId: string; viewerId: string }>({
      query: ({ activityId }) => `/activity/activityId/${activityId}`,
      providesTags: (result, error, { activityId }) => [Tags.activities, { type: Tags.activities, id: activityId }],
    }),
    getLocationsByActivityId: query<ActivityLocationsResponse | null, GetActivityLocationsRequest>({
      query: ({ activityId, replay, raw, recordCategory }: GetActivityLocationsRequest) =>
        `/activity/${activityId}/locations${createSearchParams({
          replay: replay || undefined,
          raw: raw || undefined,
          recordCategory,
        })}`,
      providesTags: [Tags.activities],
    }),
    getActivityRecords: query<ActivityRecordsResponse, GetActivityRecordsRequest>({
      query: ({ userId, category, includeExcluded }) =>
        `/activity/${userId}/records${createSearchParams({ category, includeExcluded: includeExcluded || undefined })}`,
      providesTags: [Tags.activities],
    }),
    setActivityRecordExclusion: mutation<
      { id: string; excludedFromRecords: boolean },
      SetActivityRecordExclusionRequest
    >({
      query: ({ activityId, excluded }) => ({
        url: `/activity/${activityId}/records-exclusion`,
        method: Methods.patch,
        body: { excluded },
      }),
      invalidatesTags: [Tags.activities],
    }),
    normalizeActivityRoute: mutation<ActivityRouteNormalizationResponse, ActivityRouteNormalizationRequest>({
      query: ({ activityId }) => ({
        url: `/activity/${activityId}/normalize-route`,
        method: Methods.post,
      }),
      invalidatesTags: [Tags.activities, Tags.statistics],
    }),
    restoreOriginalActivityRoute: mutation<ActivityRouteNormalizationResponse, ActivityRouteNormalizationRequest>({
      query: ({ activityId }) => ({
        url: `/activity/${activityId}/restore-original-route`,
        method: Methods.post,
      }),
      invalidatesTags: [Tags.activities, Tags.statistics],
    }),
    prepareActivityNavigationInstructions: mutation<
      ActivityNavigationInstructionsResponse,
      ActivityNavigationInstructionsRequest
    >({
      query: (body) => ({
        url: '/activity/navigation/instructions',
        method: Methods.post,
        body,
      }),
    }),
    uploadRawActivityLocations: mutation<void, UploadRawActivityLocationsRequest>({
      query: ({ activityId, locations }) => ({
        url: `/activity/${activityId}/locations/raw`,
        method: Methods.post,
        body: { locations },
      }),
    }),
    getActivityChartData: query<ActivityChartDataResponse | null, { activityId: string; viewerId: string }>({
      query: ({ activityId }) => '/activity/' + activityId + '/chart-data',
      providesTags: (result, error, { activityId }) => [Tags.activities, { type: Tags.activities, id: activityId }],
    }),
    getStravaMigrationStatus: query<ActivityMigrationJobResponse, string>({
      query: (jobId: string) => `/activity/migration-strava/jobs/${jobId}`,
    }),
    getCurrentStravaMigrationStatus: query<ActivityMigrationJobResponse | null, void>({
      query: () => '/activity/migration-strava/current',
    }),
    setActivityFavorite: mutation<ActivityFavoriteMutationResponse, SetActivityFavoriteRequest>({
      query: ({ id, isFavorite }) => ({
        url: `/${Routes.activity}/${id}/${Routes.favorite}`,
        method: Methods.patch,
        body: { isFavorite },
      }),
      invalidatesTags: [Tags.activities],
    }),
    updateActivityInfo: mutation<ActivityMutationResponse, ActivityUpdateRequest>({
      query: ({ body, id }) => ({
        url: `/activity/${id}`,
        method: Methods.patch,
        body,
      }),
      invalidatesTags: [Tags.activities, Tags.statistics, Tags.equipment],
    }),
    appendActivityMedia: mutation<ActivityMediaMutationResponse, AppendActivityMediaRequest>({
      query: ({ id, media }) => ({
        url: `/activity/${id}/media`,
        method: Methods.post,
        body: { media },
      }),
      invalidatesTags: [Tags.activities],
    }),
    deleteActivityMedia: mutation<void, DeleteActivityMediaRequest>({
      query: ({ activityId, mediaId }) => ({
        url: `/activity/${activityId}/media/${mediaId}`,
        method: Methods.delete,
      }),
      invalidatesTags: [Tags.activities],
    }),
    addActivityByUserId: mutation<ActivityMutationResponse, ActivityToSend>({
      query: ({ body, id }: ActivityToSend) => ({
        url: `/activity/${id}`,
        method: Methods.post,
        body,
      }),
      invalidatesTags: [Tags.activities, Tags.statistics, Tags.equipment],
    }),
    importWatchWorkouts: mutation<WatchWorkoutBatchImportResponse, WatchWorkoutsImportRequest>({
      query: ({ id, workouts }) => ({
        url: `/activity/${id}/watch-import`,
        method: Methods.post,
        body: { workouts },
      }),
      invalidatesTags: (result) => (result ? [Tags.activities, Tags.statistics] : []),
    }),
    checkWatchWorkoutSyncCandidates: mutation<WatchWorkoutSyncCandidatesResponse, WatchWorkoutSyncCandidatesRequest>({
      query: ({ id, workouts }) => ({
        url: `/activity/${id}/watch-import/check`,
        method: Methods.post,
        body: { workouts },
      }),
    }),
    deleteActivityById: mutation<void, string>({
      query: (id: string) => ({
        url: `/activity/${id}`,
        method: Methods.delete,
      }),
      invalidatesTags: [Tags.activities, Tags.statistics, Tags.equipment],
    }),
    getSeveralActivitiesByTheirIds: query<ActivityListItemResponse[], GetActivitiesByIdsRequest>({
      query: ({ ids }) => ({
        url: `/activity/activityIds${createSearchParams({ ids })}`,
      }),
      providesTags: [Tags.activities],
    }),
  }),
});

export const {
  useUpdateActivityInfoMutation,
  useAppendActivityMediaMutation,
  useDeleteActivityMediaMutation,
  useGetActivitiesWithRoutesInfiniteQuery,
  useGetFavoriteActivitiesInfiniteQuery,
  useSetActivityFavoriteMutation,
  useGetAllActivityMediaByUserIdInfiniteQuery,
  useGetHomeActivityFeedsInfiniteQuery,
  useGetActivityByActivityIdQuery,
  useGetLocationsByActivityIdQuery,
  useGetActivityRecordsQuery,
  useSetActivityRecordExclusionMutation,
  useNormalizeActivityRouteMutation,
  useRestoreOriginalActivityRouteMutation,
  usePrepareActivityNavigationInstructionsMutation,
  useLazyGetLocationsByActivityIdQuery,
  useGetActivityChartDataQuery,
  useGetStravaMigrationStatusQuery,
  useGetCurrentStravaMigrationStatusQuery,
  useAddActivityByUserIdMutation,
  useUploadRawActivityLocationsMutation,
  useImportWatchWorkoutsMutation,
  useCheckWatchWorkoutSyncCandidatesMutation,
  useDeleteActivityByIdMutation,
  useGetSeveralActivitiesByTheirIdsQuery,
} = activityApi;
