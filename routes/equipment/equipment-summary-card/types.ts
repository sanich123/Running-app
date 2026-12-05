import type { LANGUAGES } from '@const/enums';
import type { EquipmentResponse } from '@R/services/equipment/types';

export interface EquipmentSummaryCardProps {
  equipment: EquipmentResponse;
  language: LANGUAGES;
  isUpdating: boolean;
  showActions?: boolean;
  onEdit: () => void;
  onRetire: () => void;
  onRestore: () => void;
}
