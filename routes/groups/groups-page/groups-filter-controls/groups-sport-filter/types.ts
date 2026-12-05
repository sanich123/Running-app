import type { GroupSport } from '@R/services/groups/types';

export interface GroupsSportFilterProps {
  allActivities: string;
  sport: GroupSport | null;
  sportLabels: Record<GroupSport, string>;
  onChange: (sport: GroupSport | null) => void;
}
