import { Suspense } from 'react';
import { LazyGroupMembersPage } from '@Routes/app-routes/const';
import FullPageActivityLoader from '@S/full-page-activity-loader/full-page-activity-loader';

export default function GroupMembersRoute() {
  return (
    <Suspense fallback={<FullPageActivityLoader />}>
      <LazyGroupMembersPage />
    </Suspense>
  );
}
