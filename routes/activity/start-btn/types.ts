export interface StartBtnProps {
  isReadyToRecordLocation: boolean;
  isGettingLocation?: boolean;
  isCompact?: boolean;
  onTrackingActionInProgressChange?: (isInProgress: boolean) => void;
}
