import { Suspense } from 'react';
import { LazyEquipmentDetailPage } from '@Routes/app-routes/const';
import FullPageActivityLoader from '@S/full-page-activity-loader/full-page-activity-loader';

export default function EquipmentDetailRoute() {
  return (
    <Suspense fallback={<FullPageActivityLoader />}>
      <LazyEquipmentDetailPage />
    </Suspense>
  );
}
