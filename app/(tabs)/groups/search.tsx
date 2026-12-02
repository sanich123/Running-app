import { Suspense } from 'react';
import { LazyGroupsSearchPage } from '@Routes/app-routes/const';
import FullPageActivityLoader from '@S/full-page-activity-loader/full-page-activity-loader';

export default function GroupsSearchRoute() {
  return (
    <Suspense fallback={<FullPageActivityLoader />}>
      <LazyGroupsSearchPage />
    </Suspense>
  );
}
