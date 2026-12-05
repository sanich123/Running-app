interface EndpointDefinition {
  invalidatesTags?: unknown;
  providesTags?: unknown;
}

interface EndpointBuilder {
  query: (definition: EndpointDefinition) => EndpointDefinition;
  mutation: (definition: EndpointDefinition) => EndpointDefinition;
  infiniteQuery: (definition: EndpointDefinition) => EndpointDefinition;
}

interface LikeMutationArgs {
  activityId: string;
}
type InvalidateTags = (result: unknown, error: unknown, args: LikeMutationArgs) => unknown;
type CommentInvalidateTags = (result: unknown, error: unknown, args: { id?: string; activityId?: string }) => unknown;

describe('RTK Query cache invalidation contracts', () => {
  it('declares invalidation for every cache-mutating endpoint', async () => {
    const endpointDefinitions: Record<string, EndpointDefinition> = {};
    const builder: EndpointBuilder = {
      query: (definition: EndpointDefinition) => definition,
      mutation: (definition: EndpointDefinition) => definition,
      infiniteQuery: (definition: EndpointDefinition) => definition,
    };

    jest.resetModules();
    jest.doMock('@R/runich-api/runich-api', () => ({
      runichApi: {
        injectEndpoints: ({
          endpoints,
        }: {
          endpoints: (builder: EndpointBuilder) => Record<string, EndpointDefinition>;
        }) => {
          const definitions = endpoints(builder);
          Object.assign(endpointDefinitions, definitions);
          return { endpoints: definitions };
        },
      },
    }));

    jest.isolateModules(() => {
      require('./activity/activity');
      require('./comments/comments');
      require('./followers/followers');
      require('./likes/likes');
      require('./profile/profile');
      require('./statistics/statistics');
    });

    const invalidatingEndpoints = Object.entries(endpointDefinitions)
      .filter(([, definition]) => definition.invalidatesTags !== undefined)
      .map(([name]) => name)
      .sort();

    expect(invalidatingEndpoints).toEqual([
      'addActivityByUserId',
      'addFriend',
      'appendActivityMedia',
      'createProfileByUserId',
      'deleteActivityById',
      'deleteActivityMedia',
      'deleteCommentByCommentId',
      'deleteFriend',
      'deleteLike',
      'deleteLikeToComment',
      'importWatchWorkouts',
      'normalizeActivityRoute',
      'postCommentWithActivityId',
      'restoreOriginalActivityRoute',
      'sendLike',
      'sendLikeToComment',
      'setActivityFavorite',
      'setActivityRecordExclusion',
      'updateActivityInfo',
      'updateCommentByCommentId',
      'updateProfileByUserId',
    ]);
    expect(invalidatingEndpoints).toHaveLength(21);

    for (const endpointName of invalidatingEndpoints) {
      expect(endpointDefinitions[endpointName].invalidatesTags).toBeDefined();
    }

    const sendLikeInvalidatesTags = endpointDefinitions.sendLike.invalidatesTags as InvalidateTags;
    const deleteLikeInvalidatesTags = endpointDefinitions.deleteLike.invalidatesTags as InvalidateTags;
    const activityId = 'activity-id';

    expect(sendLikeInvalidatesTags(undefined, undefined, { activityId })).toEqual([{ type: 'likes', id: activityId }]);
    expect(deleteLikeInvalidatesTags(undefined, undefined, { activityId })).toEqual([
      { type: 'likes', id: activityId },
    ]);

    const postCommentInvalidatesTags = endpointDefinitions.postCommentWithActivityId
      .invalidatesTags as CommentInvalidateTags;
    const deleteCommentInvalidatesTags = endpointDefinitions.deleteCommentByCommentId
      .invalidatesTags as CommentInvalidateTags;
    const updateCommentInvalidatesTags = endpointDefinitions.updateCommentByCommentId
      .invalidatesTags as CommentInvalidateTags;
    expect(postCommentInvalidatesTags(undefined, undefined, { id: activityId })).toEqual([
      { type: 'comments', id: activityId },
      { type: 'commentCounts', id: activityId },
    ]);
    expect(deleteCommentInvalidatesTags(undefined, undefined, { activityId })).toEqual([
      { type: 'comments', id: activityId },
      { type: 'commentCounts', id: activityId },
    ]);
    expect(updateCommentInvalidatesTags(undefined, undefined, { activityId })).toEqual([
      { type: 'comments', id: activityId },
    ]);
    expect(endpointDefinitions.deleteActivityById.invalidatesTags).toEqual(['activities', 'statistics', 'equipment']);
    expect(endpointDefinitions.addActivityByUserId.invalidatesTags).toEqual(['activities', 'statistics', 'equipment']);
    expect(endpointDefinitions.updateActivityInfo.invalidatesTags).toEqual(['activities', 'statistics', 'equipment']);

    for (const endpointName of [
      'getAnnualStatisticsByUserId',
      'getCurrentWeekStatistics',
      'getAllTimeStatisticsByUserId',
      'getMonthStatistics',
    ]) {
      expect(endpointDefinitions[endpointName].providesTags).toEqual(['statistics']);
    }
  });
});
