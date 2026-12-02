import type { MigrationCopy } from '../const';
import type { MigrationViewState } from '../hooks';
import type { MigrationSource } from '@U/migration-strava/sources';

export interface MigrationStatusProps {
  state: MigrationViewState;
  copy: MigrationCopy;
  isProcessing: boolean;
  isCancelAvailable: boolean;
  isForegroundUploadSession: boolean;
  source?: MigrationSource;
  onChooseArchive: (source?: MigrationSource) => void;
  onCancel: () => void;
  onDismissError: () => void;
}
