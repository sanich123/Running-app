export type EquipmentType = 'shoes' | 'bike';

export type EquipmentBikeType = 'road' | 'mountain' | 'gravel' | 'electric' | 'city' | 'other';

export interface EquipmentResponse {
  id: string;
  type: EquipmentType;
  name: string | null;
  brand: string | null;
  model: string | null;
  bikeType: EquipmentBikeType | null;
  initialDistanceMeters: number;
  distanceLimitMeters: number | null;
  isDefault: boolean;
  retiredAt: string | null;
  totalDistanceMeters: number;
  activityCount: number;
  createdAt: string;
}

export interface SaveEquipmentRequest {
  type: EquipmentType;
  name?: string | null;
  brand?: string | null;
  model?: string | null;
  bikeType?: EquipmentBikeType | null;
  initialDistanceMeters?: number;
  distanceLimitMeters?: number | null;
  isDefault?: boolean;
}

export type UpdateEquipmentRequest = Partial<Omit<SaveEquipmentRequest, 'type'>> & { isRetired?: boolean };

export interface EquipmentActivity {
  id: string;
  title: string | null;
  date: string;
  sport: string;
  distance: number;
  duration: number;
}

export interface EquipmentActivitiesResponse {
  activities: EquipmentActivity[];
  hasMore: boolean;
  nextCursor: string | null;
}
