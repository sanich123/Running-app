import { Suspense } from 'react';
import { LazyEquipmentPage } from '@Routes/app-routes/const';
import FullPageActivityLoader from '@S/full-page-activity-loader/full-page-activity-loader';

export default function EquipmentRoute() {
  return (
    <Suspense fallback={<FullPageActivityLoader />}>
      <LazyEquipmentPage />
    </Suspense>
  );
}
