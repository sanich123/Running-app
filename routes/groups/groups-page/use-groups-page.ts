import { useMemo } from 'react';
import { useAppSelector } from '@R/typed-hooks';
import { GROUPS_COPY } from '../const';

export default function useGroupsPage() {
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = GROUPS_COPY[language];
  const query = useMemo(() => ({ scope: 'mine' as const }), []);

  return { copy, query };
}
