export interface MapControlsProps {
  mapZoomLevel: number;
  isCenteringOnCurrentLocation: boolean;
  isSatellite: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onCenterOnCurrentLocation: () => void;
  onToggleMapStyle: () => void;
}
