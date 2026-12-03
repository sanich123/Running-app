import { Suspense } from 'react';
import { LazyActivityRecordsPage } from '@Routes/app-routes/const';
import FullPageActivityLoader from '@S/full-page-activity-loader/full-page-activity-loader';

export default function ActivityRecordsRoute() {
  return (
    <Suspense fallback={<FullPageActivityLoader />}>
      <LazyActivityRecordsPage />
    </Suspense>
  );
}
