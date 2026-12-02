import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

export type GroupDetailTab = 'distance' | 'posts' | 'events';
export type GroupDetailScrollHandler = (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
export interface GroupDetailScrollHandlerRef {
  current: GroupDetailScrollHandler | null;
}
