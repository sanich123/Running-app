import type { ReactNode } from 'react';
import type { MapControlButtonProps } from '@S/map-control-button/types';

export type MapControlStackAction = Omit<MapControlButtonProps, 'buttonSize' | 'iconSize'>;

export interface MapControlStackProps {
  actions: MapControlStackAction[];
  children?: ReactNode;
  testID?: string;
}
