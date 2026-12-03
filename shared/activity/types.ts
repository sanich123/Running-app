export interface ActivityLocation {
  coords: {
    latitude: number;
    longitude: number;
    altitude?: number | null;
    accuracy?: number | null;
    altitudeAccuracy?: number | null;
    heading?: number | null;
    speed?: number | null;
    timestamp?: number | null;
    mocked?: boolean | null;
  };
  timestamp?: number;
  mocked?: boolean | null;
}

export interface ActivityHeartRateSample {
  /** Unix timestamp in milliseconds. */
  timestamp: number;
  beatsPerMinute: number;
}

export interface ActivityKilometreSplit {
  lastKilometerDuration: number;
  lastKilometerAltitude: number;
  kilometerPoint?: ActivityLocation;
  lastKilometerSteps?: number | null;
}
