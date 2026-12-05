import { http, HttpResponse } from 'msw';
import { MOCK_GROUP_DETAILS, MOCK_GROUP_PAGE } from '@T/responses/groups';
import {
  MOCK_SERVER_ACTIVITIES,
  MOCK_SERVER_ACTIVITY,
  MOCK_SERVER_CHART_DATA,
  MOCK_SERVER_IDS,
  MOCK_SERVER_MIGRATION_JOB,
  MOCK_SERVER_NOTIFICATION_UNREAD_COUNT,
  MOCK_SERVER_PROFILE,
  MOCK_SERVER_SUBSCRIPTION,
} from '@T/responses/runich';
import {
  getActivityByActivityId,
  getAllActivitiesByUserId,
  getAllCtivitiesByUserIdFailure,
  getEmptyListActivitiesByUserId,
  getPhotosFromActivities,
  getPhotosFromActivitiesFailure,
  postActivityFailure,
  postActivitySuccess,
} from './endpoints/activity';
import {
  getCommentsFailure,
  successGetComments,
  successGetOneComment,
  successGetTwoComment,
  successLikeToComment,
} from './endpoints/comment';
import {
  addFriendSuccess,
  deleteFriendSuccess,
  getFollowersFailure,
  getFollowersSuccess,
  getFollowingsSuccess,
} from './endpoints/friend';
import { likeToActivitySucces, postLikeSuccess } from './endpoints/like';
import { getProfileFailure, getProfileSuccess, getProfileWithoutPhoto } from './endpoints/profile';
import {
  getServerActivities,
  getServerActivity,
  getServerAllStatistics,
  getServerComments,
  getServerCommentLikes,
  getServerFollowers,
  getServerFollowings,
  getServerLikes,
  getServerLocations,
  getServerMonthStatistics,
  getServerPhotos,
  getServerProfile,
  getServerUsers,
  getServerWeekStatistics,
  getServerYearStatistics,
} from './endpoints/server-responses';
import { addUser } from './endpoints/user';
export const BASE_URL = process.env.EXPO_PUBLIC_BASE_URL ?? 'http://localhost:3000';

export const handlers = [
  http.get(`${BASE_URL}/equipment`, () => HttpResponse.json([])),
  http.get(`${BASE_URL}/groups`, ({ request }) => {
    const scope = new URL(request.url).searchParams.get('scope');
    return HttpResponse.json(scope === 'mine' ? [] : [MOCK_GROUP_DETAILS]);
  }),
  http.get(`${BASE_URL}/subscription/me`, () => HttpResponse.json(MOCK_SERVER_SUBSCRIPTION)),
  http.get(`${BASE_URL}/notification/unread-count`, () => HttpResponse.json(MOCK_SERVER_NOTIFICATION_UNREAD_COUNT)),
  http.get(`${BASE_URL}/notification`, () =>
    HttpResponse.json({ notifications: [], hasMore: false, nextCursor: null }),
  ),
  http.patch(`${BASE_URL}/notification/:notificationId/read`, () => HttpResponse.json({ updated: 1 })),
  http.patch(`${BASE_URL}/notification/read-all`, () => HttpResponse.json({ updated: 0 })),
  http.get(`${BASE_URL}/notification/push-token`, () => HttpResponse.json({ enabled: false })),
  http.post(`${BASE_URL}/notification/push-token`, () => HttpResponse.json({ enabled: true })),
  http.delete(`${BASE_URL}/notification/push-token`, () => HttpResponse.json({ enabled: false, updated: 1 })),
  http.get(`${BASE_URL}/activity/migration-strava/current`, () => HttpResponse.json(MOCK_SERVER_MIGRATION_JOB)),
  http.get(`${BASE_URL}/groups/:groupId`, ({ params }) =>
    HttpResponse.json({ ...MOCK_GROUP_DETAILS, id: `${params.groupId}` }),
  ),
  http.get(`${BASE_URL}/groups/:groupId/members`, ({ request }) =>
    HttpResponse.json(new URL(request.url).searchParams.has('limit') ? MOCK_GROUP_PAGE : MOCK_GROUP_PAGE.items),
  ),
  http.get(`${BASE_URL}/groups/:groupId/statistics/month`, () => HttpResponse.json(MOCK_GROUP_PAGE)),
  http.get(`${BASE_URL}/groups/:groupId/posts`, () => HttpResponse.json(MOCK_GROUP_PAGE)),
  http.get(`${BASE_URL}/groups/:groupId/events`, ({ request }) =>
    HttpResponse.json(new URL(request.url).searchParams.has('limit') ? MOCK_GROUP_PAGE : MOCK_GROUP_PAGE.items),
  ),
  http.post(`${BASE_URL}/groups/:groupId/join`, ({ params }) =>
    HttpResponse.json({
      ...MOCK_GROUP_DETAILS,
      id: `${params.groupId}`,
      currentMembership: {
        status: MOCK_GROUP_DETAILS.privacy === 'closed' ? 'pending' : 'active',
        role: 'member',
        notificationPreference: 'all',
        feedPreference: 'all',
      },
    }),
  ),
  http.delete(`${BASE_URL}/groups/:groupId/membership`, () => new HttpResponse(null, { status: 204 })),
  http.patch(`${BASE_URL}/groups/:groupId/members/:userId`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ userId: params.userId, ...body, role: 'member' });
  }),
  http.delete(`${BASE_URL}/groups/:groupId`, () => new HttpResponse(null, { status: 204 })),
  http.post(`${BASE_URL}/groups`, () => HttpResponse.json({ ...MOCK_GROUP_DETAILS, id: 'new-group' }, { status: 201 })),
  http.patch(`${BASE_URL}/groups/:groupId`, ({ params }) =>
    HttpResponse.json({ ...MOCK_GROUP_DETAILS, id: `${params.groupId}` }),
  ),
  http.post(`${BASE_URL}/groups/:groupId/posts`, () => HttpResponse.json({ id: 'new-post' }, { status: 201 })),
  http.post(`${BASE_URL}/groups/:groupId/events`, () => HttpResponse.json({ id: 'new-event' }, { status: 201 })),
  http.get(`${BASE_URL}/admin/access`, () => HttpResponse.json({ roles: [], permissions: [], isSuperuser: false })),
  http.get(`${BASE_URL}/user/${MOCK_SERVER_IDS.userId}/profile`, getServerProfile),
  http.get(`${BASE_URL}/profile/filter`, getServerUsers),
  http.get(`${BASE_URL}/activity/${MOCK_SERVER_IDS.userId}`, getServerActivities),
  http.get(`${BASE_URL}/activity/${MOCK_SERVER_IDS.userId}/all`, getServerActivities),
  http.get(`${BASE_URL}/activity/${MOCK_SERVER_IDS.userId}/media`, getServerPhotos),
  http.get(`${BASE_URL}/activity/activityId/${MOCK_SERVER_IDS.activityId}`, getServerActivity),
  http.get(`${BASE_URL}/activity/activityId/:activityId`, ({ params }) =>
    HttpResponse.json({ ...MOCK_SERVER_ACTIVITY, id: `${params.activityId}` }),
  ),
  http.get(`${BASE_URL}/activity/activityIds`, () => HttpResponse.json(MOCK_SERVER_ACTIVITIES.activities)),
  http.get(`${BASE_URL}/activity/:activityId/chart-data`, () => HttpResponse.json(MOCK_SERVER_CHART_DATA)),
  http.get(`${BASE_URL}/activity/${MOCK_SERVER_IDS.activityId}/locations`, getServerLocations),
  http.get(`${BASE_URL}/like/${MOCK_SERVER_IDS.activityId}`, getServerLikes),
  http.get(`${BASE_URL}/comment/${MOCK_SERVER_IDS.activityId}`, getServerComments),
  http.get(`${BASE_URL}/comment/${MOCK_SERVER_IDS.commentId}/like`, getServerCommentLikes),
  http.get(`${BASE_URL}/friend/${MOCK_SERVER_IDS.userId}`, getServerFollowings),
  http.get(`${BASE_URL}/friend/${MOCK_SERVER_IDS.userId}/followers`, getServerFollowers),
  http.get(`${BASE_URL}/statistics/${MOCK_SERVER_IDS.userId}/all`, getServerAllStatistics),
  http.get(`${BASE_URL}/statistics/${MOCK_SERVER_IDS.userId}/week`, getServerWeekStatistics),
  http.get(`${BASE_URL}/statistics/${MOCK_SERVER_IDS.userId}/year-month`, getServerMonthStatistics),
  http.get(`${BASE_URL}/statistics/${MOCK_SERVER_IDS.userId}/year-category`, getServerYearStatistics),
  http.patch(`${BASE_URL}/user/:profileId/profile`, () => HttpResponse.json(MOCK_SERVER_PROFILE)),
  http.post(`${BASE_URL}/activity/${MOCK_SERVER_IDS.userId}`, () =>
    HttpResponse.json(MOCK_SERVER_ACTIVITY, { status: 201 }),
  ),
  http.post(`${BASE_URL}/auth/confirm-email`, () => HttpResponse.json({ accessToken: 'test-access-token' })),
  http.post(`${BASE_URL}/auth/logout`, () => new HttpResponse(null, { status: 204 })),
  http.post(`${BASE_URL}/email/feedback`, () => HttpResponse.json({})),
  http.post(`${BASE_URL}/activity/someUserId`, postActivitySuccess),
  http.post(`${BASE_URL}/activity/someWrongUserId`, postActivityFailure),
  http.get(`${BASE_URL}/activity/activityId/someActivityId`, getActivityByActivityId),
  http.get(`${BASE_URL}/activity/someUserId/all`, getAllActivitiesByUserId),
  http.get(`${BASE_URL}/activity/someUserIdWithEmptyFriendsActivities/all`, getEmptyListActivitiesByUserId),
  http.get(`${BASE_URL}/activity/someIdThatRejectsWithAnError/all`, getAllCtivitiesByUserIdFailure),
  http.get(`${BASE_URL}/activity/someUserId/media`, getPhotosFromActivities),
  http.get(`${BASE_URL}/activity/someWrongUserId/media`, getPhotosFromActivitiesFailure),
  http.get(`${BASE_URL}/user/someUserId/profile`, getProfileSuccess),
  http.get(`${BASE_URL}/profile/926f4a53-08b5-43c6-99ee-cf31fdfbb49b`, getProfileSuccess),
  http.get(`${BASE_URL}/profile/7857abb1-b125-4f39-becf-8f30216b46ec`, getProfileSuccess),
  http.get(`${BASE_URL}/profile/a6135312-595f-4524-b3f3-496a05165d22`, getProfileSuccess),
  http.get(`${BASE_URL}/user/someUserIdWithAnError/profile`, getProfileFailure),
  http.get(`${BASE_URL}/user/someUserIdWithoutPhoto/profile`, getProfileWithoutPhoto),
  http.get(`${BASE_URL}/like/someActivityId`, likeToActivitySucces),
  http.get(`${BASE_URL}/like/617dddae-05b3-418a-9a8e-5d408a1b897a`, likeToActivitySucces),
  http.get(`${BASE_URL}/like/e315eb5b-989c-4215-9d14-d77f4e7e2974`, likeToActivitySucces),
  http.post(`${BASE_URL}/like`, postLikeSuccess),
  http.get(`${BASE_URL}/comment/922dca27-f99c-4165-96d6-5a04bbb6e9cb/like`, successLikeToComment),
  http.get(`${BASE_URL}/comment/2fd0916a-1fb8-44c4-bb6a-021c092f2713/like`, successLikeToComment),
  http.get(`${BASE_URL}/comment/f8266ab2-c911-47a5-852f-2fd91b1c31c5/like`, successLikeToComment),
  http.get(`${BASE_URL}/comment/189d2c10-463c-42f5-9f09-5e9fa6aa2720`, successGetComments),
  http.get(`${BASE_URL}/comment/activityIdWithOneComment`, successGetOneComment),
  http.get(`${BASE_URL}/comment/activityIdWithTwoComments`, successGetTwoComment),
  http.get(`${BASE_URL}/comment/e315eb5b-989c-4215-9d14-d77f4e7e2974`, successGetComments),
  http.get(`${BASE_URL}/comment/someActivityId`, successGetOneComment),
  http.get(`${BASE_URL}/comment/someWrongActivityId`, getCommentsFailure),
  http.delete(`${BASE_URL}/friend/0326e84a-946b-42da-b662-658c4c9a50d9`, deleteFriendSuccess),
  http.post(`${BASE_URL}/friend/someFriendId`, addFriendSuccess),
  http.get(`${BASE_URL}/friend/7857abb1-b125-4f39-becf-8f30216b46ec/followers`, getFollowersSuccess),
  http.get(`${BASE_URL}/friend/926f4a53-08b5-43c6-99ee-cf31fdfbb49b`, getFollowingsSuccess),
  http.get(`${BASE_URL}/friend/926f4a53-08b5-43c6-99ee-cf31fdfbb49b/followers`, getFollowersFailure),
  http.post(`${BASE_URL}/user/someUserId/profile`, addUser),
  http.get(`${BASE_URL}/comment`, successGetComments),
  http.get(`${BASE_URL}/comment/:commentId/like`, successLikeToComment),
  http.get(`${BASE_URL}/comment/:activityId`, successGetComments),
  http.get(`${BASE_URL}/activity/:userId/media`, getPhotosFromActivities),
  http.get(`${BASE_URL}/like/:activityId`, likeToActivitySucces),
  http.get(`${BASE_URL}/friend/:userId`, getFollowingsSuccess),
];
