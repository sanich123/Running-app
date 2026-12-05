import type { RefObject } from 'react';
import type { SPORTS_BTNS_VALUES } from '@const/sports';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import type {
  ActivityGpsAnomalyResponse,
  ActivityRecordCategory,
  ActivityRecordSegmentResponse,
} from '@R/runich-api/activity-types';
import type { SerializedError } from '@reduxjs/toolkit';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { ActivityKilometreSplit, ActivityLocation } from '@S/activity/types';

export type { ActivityHeartRateSample, ActivityKilometreSplit, ActivityLocation } from '@S/activity/types';

export interface LikeType {
  id: string;
  date: string;
  activityId: string;
  authorId: string;
  profile?: ProfileType | null;
}

export interface ProfileType {
  bio?: string | null;
  birthday?: string | null;
  city?: string | null;
  createdAt?: string | null;
  gender?: string | null;
  height?: string | null;
  age?: string | null;
  id?: string;
  language?: string | null;
  name?: string | null;
  profilePhoto?: string | null;
  profilePhotoBlurhash?: string | null;
  profilePhotoReviewStatus?: 'queued' | 'processing' | 'review_required' | null;
  sport?: string | null;
  surname?: string | null;
  updatedAt?: string | null;
  userId?: string;
  weight?: string | null;
  restingHeartRate?: string | null;
  maxHeartRate?: string | null;
  emailNotifications?: boolean | null;
  pushNotifications?: boolean;
  inAppNotifications?: boolean;
  groupPostsNotifications?: boolean;
  groupEventsNotifications?: boolean;
  profileSearchVisible?: boolean;
  allowActivityInteractions?: boolean;
  allowActivityReplayViewing?: boolean;
  allowActivityHeartRateViewing?: boolean;
  allowActivityElevationViewing?: boolean;
  allowActivityPaceViewing?: boolean;
  allowActivitySharing?: boolean;
  allowNewFollowers?: boolean;
  hideActivityStatistics?: boolean;
  hideFollowingList?: boolean;
  hideProfilePhotos?: boolean;
}

export interface ActivityCardData {
  description?: string | null;
  title?: string | null;
  textModerationStatus?: 'pending' | 'processing' | 'visible' | 'hidden' | 'removed';
  date: string;
  sport: SPORTS_BTNS_VALUES | string;
  id: string;
  userId: string;
  media?: ActivityMediaItem[] | null;
  mapPhotoUrl?: string | null;
  routeOnlyMapPhotoUrl?: string | null;
  mapPhotoUrlBlurhash?: string | null;
  hideMap?: boolean;
  locationName?: string | null;
  weatherTemperature?: number | null;
  weatherWindSpeed?: number | null;
  weatherCode?: number | null;
  caloriesActive?: number | null;
  duration: number;
  distance: number;
  elevationGain: number;
  averageHeartRate?: number | null;
  minHeartRate?: number | null;
  maxHeartRate?: number | null;
  steps?: number | null;
  emotion?: string | null;
  source?: string | null;
  sourceAppName?: string | null;
  recordingDeviceManufacturer?: string | null;
  recordingDeviceModel?: string | null;
  profile: ProfileType;
  commentsLength: number;
  likesLength?: number;
  isFavorite?: boolean;
}

export interface ActivityCardProps {
  activity: ActivityCardData;
  isFullView?: boolean;
  isShowDescription: boolean;
  recordCategory?: ActivityRecordCategory;
}

export interface ActivityMediaItem {
  id?: string;
  activityId?: string;
  url?: string | null;
  thumbnail: string | null;
  blurhash?: string | null;
  aspectRatio?: number | null;
  assetId?: string;
  thumbnailAssetId?: string;
  mediaReviewStatus?: 'queued' | 'processing' | 'review_required' | 'approved' | 'rejected' | 'failed' | null;
  contentType?: string;
}

export interface ModalLikesListProps {
  bottomSheetModalRef: RefObject<BottomSheetModal | null>;
  likesLength: number;
  canViewLikes: boolean;
}

export interface DisplayActivityMapProps {
  locations: ActivityLocation[];
  kilometresSplit: ActivityKilometreSplit[];
  gpsAnomalies?: ActivityGpsAnomalyResponse[];
  recordSegment?: ActivityRecordSegmentResponse | null;
  highlightRecordSegment?: boolean;
  highlightGpsAnomalies?: boolean;
  focusedGpsAnomalyIndex?: number;
}

interface Likes {
  authorId: string;
  activityId: string;
  date: string;
  id: string;
}

export interface NumberOfLikesProps {
  likes: Likes[];
  likesLength?: number;
  error?: FetchBaseQueryError | SerializedError;
}
