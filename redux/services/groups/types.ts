export type GroupSport = 'run' | 'walk' | 'hike' | 'bike';
export type GroupCategoryTag =
  | 'casual'
  | 'brand'
  | 'team'
  | 'corporate'
  | 'coach'
  | 'creator'
  | 'event'
  | 'local'
  | 'fundraiser'
  | 'advice'
  | 'social'
  | 'other';
export type GroupPrivacy = 'open' | 'closed';
type GroupMemberStatus = 'active' | 'pending' | 'rejected';
type GroupMemberRole = 'owner' | 'admin' | 'member';
export type GroupListScope = 'all' | 'mine';
type GroupNotificationPreference = 'all' | 'announcements' | 'off';
type GroupFeedPreference = 'all' | 'admins';
type GroupPhotoReviewStatus = 'queued' | 'processing' | 'review_required' | 'approved' | null;

interface GroupMembership {
  status: GroupMemberStatus;
  role: GroupMemberRole;
  notificationPreference: GroupNotificationPreference;
  feedPreference: GroupFeedPreference;
}

export interface GroupSummary {
  id: string;
  name: string;
  description: string | null;
  sports: GroupSport[];
  categoryTags: GroupCategoryTag[];
  photoUrl: string | null;
  photoPreviewUrl: string | null;
  photoBlurhash: string | null;
  photoReviewStatus: GroupPhotoReviewStatus;
  photoPending: boolean;
  privacy: GroupPrivacy;
  locationName: string | null;
  createdAt: string;
  createdByUserId: string;
  isOwner: boolean;
  memberCount: number;
  currentMembership: GroupMembership | null;
  canManage: boolean;
  pendingRequestCount: number;
}

export interface GroupMember {
  userId: string;
  role: GroupMemberRole;
  status: GroupMemberStatus;
  joinedAt: string | null;
  profile: {
    name: string | null;
    surname: string | null;
    city: string | null;
    profilePhoto: string | null;
  } | null;
}

export interface GroupDetails extends GroupSummary {
  updatedAt: string;
}

export interface GroupsQuery {
  scope?: GroupListScope;
  search?: string;
  sport?: GroupSport;
}

export interface CreateGroupRequest {
  name: string;
  description?: string;
  sports: GroupSport[];
  categoryTags?: GroupCategoryTag[];
  photoAssetId?: string;
  privacy: GroupPrivacy;
  locationName?: string;
}

export interface UpdateGroupRequest {
  groupId: string;
  name: string;
  description: string | null;
  sports: GroupSport[];
  categoryTags: GroupCategoryTag[];
  photoAssetId?: string | null;
  privacy: GroupPrivacy;
  locationName: string | null;
}

export interface UpdateGroupMemberRequest {
  groupId: string;
  userId: string;
  status: 'active' | 'rejected' | 'removed';
}

export interface InviteGroupMembersRequest {
  groupId: string;
  inviteeUserIds: string[];
}

export interface InviteGroupMembersResult {
  sentCount: number;
  skippedCount: number;
}

export interface RespondToGroupInvitationRequest {
  groupId: string;
  notificationId: string;
  status: 'accepted' | 'declined';
}

export interface RespondToGroupInvitationResult {
  groupId: string;
  status: 'accepted' | 'declined';
}

export interface GroupMemberUpdateResult {
  userId: string;
  role: GroupMemberRole;
  status: GroupMemberStatus | 'removed';
  joinedAt?: string | null;
  profile?: GroupMember['profile'];
}

interface GroupMonthlyStatisticsItem {
  userId: string;
  profile: GroupMember['profile'];
  totalDistance: number;
}

interface GroupMonthlyStatistics {
  year: number;
  month: number;
  timeZone: string;
  items: GroupMonthlyStatisticsItem[];
}

export interface GroupMonthlyStatisticsPage extends GroupMonthlyStatistics {
  hasMore: boolean;
  nextCursor: string | null;
}

export interface GroupPage<T> {
  items: T[];
  hasMore: boolean;
  nextCursor: string | null;
}

export interface GroupMonthlyStatisticsQuery {
  groupId: string;
  year: number;
  month: number;
  timeZone: string;
}

export interface GroupPost {
  id: string;
  text: string;
  moderationStatus?: 'pending' | 'processing' | 'visible' | 'hidden' | 'removed';
  createdAt: string;
  author: { userId: string; name: string | null; profilePhoto: string | null } | null;
  photoUrl: string | null;
  photoPreviewUrl?: string | null;
  photoBlurhash?: string | null;
  photoReviewStatus?: GroupPhotoReviewStatus;
  hasPhoto?: boolean;
  photoPending?: boolean;
}

export interface CreateGroupPostRequest {
  groupId: string;
  text: string;
  photoAssetId?: string;
}

export interface GroupEvent {
  id: string;
  title: string;
  description: string | null;
  locationName: string | null;
  latitude?: number | null;
  longitude?: number | null;
  sport: GroupSport | null;
  distanceKm: number | null;
  startsAt: string;
  createdAt: string;
}

export type GroupEventAttendanceStatus = 'going' | 'maybe' | 'not_going';

export interface GroupEventAttendee {
  userId: string;
  status: GroupEventAttendanceStatus;
  profile: { name: string | null; surname: string | null; profilePhoto: string | null } | null;
}

export interface GroupEventDetails extends GroupEvent {
  attendees: GroupEventAttendee[];
  attendanceCounts: Record<GroupEventAttendanceStatus, number>;
  currentUserStatus: GroupEventAttendanceStatus | null;
  canRespond: boolean;
}

export interface GroupEventDetailsQuery {
  groupId: string;
  eventId: string;
}

export interface UpdateGroupEventAttendanceRequest extends GroupEventDetailsQuery {
  status: GroupEventAttendanceStatus;
}

export interface GroupEventsQuery {
  groupId: string;
  period: 'upcoming' | 'past';
}

export interface CreateGroupEventRequest {
  groupId: string;
  title: string;
  description?: string;
  locationName?: string;
  latitude?: number;
  longitude?: number;
  sport?: GroupSport;
  distanceKm?: number;
  startsAt: string;
}
