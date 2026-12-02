import type { GroupEventsCopy } from '../../types';

export type Coordinate = [number, number];

export interface GroupEventLocationPickerProps {
  visible: boolean;
  initialCoordinate: Coordinate;
  copy: GroupEventsCopy;
  onDismiss: () => void;
  onConfirm: (coordinate: Coordinate, locationName: string) => void;
}
