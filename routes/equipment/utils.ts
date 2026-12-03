import { EQUIPMENT_COPY } from './const';
import type { ActivityEquipmentResponse } from '@R/runich-api/activity-types';
import type { EquipmentResponse } from '@R/services/equipment/types';

export function getEquipmentTypeForSport(sport: string): 'shoes' | 'bike' | null {
  if (['run', 'walk', 'hike'].includes(sport.toLowerCase())) return 'shoes';
  if (['bike', 'ride'].includes(sport.toLowerCase())) return 'bike';
  return null;
}

export function getEquipmentDisplayName(
  equipment: Pick<EquipmentResponse, 'type' | 'name' | 'brand' | 'model'> | ActivityEquipmentResponse,
  language: keyof typeof EQUIPMENT_COPY,
) {
  const personalName = equipment.name?.trim();
  if (personalName) return personalName;

  const brandAndModel = [equipment.brand, equipment.model].filter(Boolean).join(' ').trim();
  return brandAndModel || EQUIPMENT_COPY[language].defaultName[equipment.type];
}

export function formatEquipmentDistance(distanceMeters: number, language: keyof typeof EQUIPMENT_COPY) {
  return (distanceMeters / 1000).toLocaleString(language === 'russian' ? 'ru-RU' : 'en-US', {
    maximumFractionDigits: 1,
  });
}

export function getEquipmentSubtitle(equipment: Pick<EquipmentResponse, 'name' | 'brand' | 'model'>) {
  if (!equipment.name?.trim()) return null;
  return [equipment.brand, equipment.model].filter(Boolean).join(' ') || null;
}
