import { Suspense } from 'react';
import { LazyGroupEventDetailsPage } from '@Routes/app-routes/const';
import FullPageActivityLoader from '@S/full-page-activity-loader/full-page-activity-loader';

export default function GroupEventDetailsRoute() {
  return (
    <Suspense fallback={<FullPageActivityLoader />}>
      <LazyGroupEventDetailsPage />
    </Suspense>
  );
}
