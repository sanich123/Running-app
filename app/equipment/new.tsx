import { Suspense } from 'react';
import { LazyEquipmentFormPage } from '@Routes/app-routes/const';
import FullPageActivityLoader from '@S/full-page-activity-loader/full-page-activity-loader';

export default function NewEquipmentRoute() {
  return (
    <Suspense fallback={<FullPageActivityLoader />}>
      <LazyEquipmentFormPage />
    </Suspense>
  );
}
