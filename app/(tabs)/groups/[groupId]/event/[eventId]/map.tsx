import { Suspense } from 'react';
import { LazyGroupEventMapPage } from '@Routes/app-routes/const';
import FullPageActivityLoader from '@S/full-page-activity-loader/full-page-activity-loader';

export default function GroupEventMapRoute() {
  return (
    <Suspense fallback={<FullPageActivityLoader />}>
      <LazyGroupEventMapPage />
    </Suspense>
  );
}
