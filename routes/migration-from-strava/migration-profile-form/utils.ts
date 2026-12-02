import type { ProfileValues } from './types';
import type { ProfileType } from '@S/card/types';

export function getProfileValues(profile?: ProfileType | null): ProfileValues {
  return {
    age: profile?.age ?? '',
    weight: profile?.weight ?? '',
    height: profile?.height ?? '',
    restingHeartRate: profile?.restingHeartRate ?? '',
    maxHeartRate: profile?.maxHeartRate ?? '',
    gender: profile?.gender?.toLowerCase() ?? '',
  };
}
