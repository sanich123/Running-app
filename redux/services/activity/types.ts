import type { ActivityVisibility } from '@const/activity-visibility';
import type { SPORTS_BTNS_VALUES } from '@const/sports';
import type { ActivityRecordCategory, WatchWorkoutImportIdentity } from '@R/runich-api/activity-types';
import type { LastKmSplit } from '@R/slices/location/types';
import type { EMOTIONS_BTNS_VALUES } from '@Routes/save-activity-page/emotion-btns/const';
import type { ActivityHeartRateSample } from '@S/card/types';
import type { LocationObject } from 'expo-location';

export interface FinishedActivity {
  date?: string;
  timeZone?: string;
  locations: LocationObject[];
  duration: number;
  speed: number;
  distance: number;
  steps?: number;
  kilometresSplit?: LastKmSplit[];
}

interface ActivityAdditionalInfo {
  title: string;
  description: string;
  sport: SPORTS_BTNS_VALUES;
  emotion: EMOTIONS_BTNS_VALUES;
  visibility: ActivityVisibility;
  hideMap?: boolean;
  equipmentId?: string | null;
  media: ActivityMediaInput[];
  timeZone: string;
}

interface ActivityMediaInput {
  url?: string;
  thumbnail?: string | null;
  blurhash?: string | null;
  aspectRatio?: number | null;
  assetId?: string;
  thumbnailAssetId?: string;
}

export interface ActivityToSend {
  body: FinishedActivity & ActivityAdditionalInfo;
  id: string;
}

export interface WatchWorkoutToSend extends FinishedActivity {
  source: 'health-connect' | 'healthkit';
  sourceActivityId: string;
  sourceAppName?: string;
  recordingDeviceManufacturer?: string;
  recordingDeviceModel?: string;
  sport: SPORTS_BTNS_VALUES | string;
  title?: string;
  heartRateSamples?: ActivityHeartRateSample[];
  caloriesActive?: number;
}

export interface WatchWorkoutsImportRequest {
  id: string;
  workouts: WatchWorkoutToSend[];
}

export interface WatchWorkoutSyncCandidatesRequest {
  id: string;
  workouts: WatchWorkoutImportIdentity[];
}

type ActivityEditableInfo = Pick<
  ActivityAdditionalInfo,
  'title' | 'description' | 'sport' | 'emotion' | 'visibility' | 'hideMap' | 'equipmentId'
>;
type ActivityEditableMetrics = Pick<FinishedActivity, 'date' | 'distance' | 'duration' | 'speed'>;

export interface ActivityUpdateRequest {
  id: string;
  body: Partial<ActivityEditableInfo & ActivityEditableMetrics>;
}

export interface AppendActivityMediaRequest {
  id: string;
  media: ActivityMediaInput[];
}

export interface DeleteActivityMediaRequest {
  activityId: string;
  mediaId: string;
}

export interface GetActivityLocationsRequest {
  activityId: string;
  replay?: boolean;
  raw?: boolean;
  recordCategory?: ActivityRecordCategory;
}

export interface GetActivityRecordsRequest {
  userId: string;
  category?: ActivityRecordCategory;
  includeExcluded?: boolean;
}

export interface SetActivityRecordExclusionRequest {
  activityId: string;
  excluded: boolean;
}

export interface ActivityRouteNormalizationRequest {
  activityId: string;
}

export interface ActivityNavigationInstructionsRequest {
  shape: { lat: number; lon: number }[];
  costing: 'pedestrian' | 'bicycle';
  language: 'ru-RU' | 'en-US';
}

export interface ActivityNavigationInstructionsResponse {
  legs: {
    shape: string;
    maneuvers: {
      type: number;
      beginShapeIndex: number;
      instruction: string;
      voiceInstruction: string;
    }[];
  }[];
}

export interface UploadRawActivityLocationsRequest {
  activityId: string;
  locations: LocationObject[];
}

export interface GetActivityMediaRequest {
  userId: string;
  take: number;
}

export interface GetActivitiesByIdsRequest {
  ids: string;
}

export interface GetActivitiesWithRoutesRequest {
  search?: string;
  month?: number;
  day?: number;
  year?: number;
  timeZone: string;
}

export interface SetActivityFavoriteRequest {
  id: string;
  isFavorite: boolean;
}

/** Kept as an alias for existing imports. */
