export type NavigationGuidanceLanguage = 'ru-RU' | 'en-US';
export type NavigationGuidanceCosting = 'pedestrian' | 'bicycle';
export type NavigationGuidanceDirection = 'left' | 'right' | 'straight' | 'roundabout';
export type NavigationGuidanceSource = 'geometry' | 'valhalla';

export interface NavigationGuidanceCue {
  id: string;
  coordinate: [number, number];
  distanceAlongRouteMeters: number;
  direction: NavigationGuidanceDirection;
  instruction: string;
  voiceInstruction: string;
  source: NavigationGuidanceSource;
}

export interface NavigationGuidanceCache {
  fingerprint: string;
  costing: NavigationGuidanceCosting;
  language: NavigationGuidanceLanguage;
  cues: NavigationGuidanceCue[];
}
