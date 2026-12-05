import { useState } from 'react';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { StyleSheet, View } from 'react-native';
import { useTheme } from 'react-native-paper';
import { useGetUserProfileByUserIdQuery } from '@R/services/profile/profile';
import { resetMigration } from '@R/slices/migration/migration';
import { useAppDispatch, useAppSelector } from '@R/typed-hooks';
import { MIGRATION_SOURCES } from '@U/migration-strava/sources';
import { MIGRATION_STATES } from './const';
import MigrationInstructions from './migration-instructions/migration-instructions';
import MigrationProfileForm from './migration-profile-form/migration-profile-form';
import MigrationSourceSelector from './migration-source-selector/migration-source-selector';
import MigrationStatus from './migration-status/migration-status';
import MigrationStatusSync from './migration-status-sync/migration-status-sync';
import useMigrationController from './use-migration-controller';
import type { MigrationSource } from '@U/migration-strava/sources';

export default function MigrationFromStrava() {
  const dispatch = useAppDispatch();
  const { language } = useAppSelector(({ settings }) => settings);
  const { userId } = useAppSelector(({ auth }) => auth);
  const { colors } = useTheme();
  const { handleCancel, handleChooseArchive, isCancelAvailable, isForegroundUploadSession, state } =
    useMigrationController();
  const copy = MIGRATION_STATES[language];
  const [selectedSource, setSelectedSource] = useState<MigrationSource | null>(null);
  const [isProfileReady, setIsProfileReady] = useState(false);
  const { data: profile, isLoading: isProfileLoading } = useGetUserProfileByUserIdQuery(userId, { skip: !userId });
  const hasMigrationJob = Boolean(state.jobId);
  const activeSource = selectedSource ?? state.job?.source ?? (state.jobId ? MIGRATION_SOURCES.strava : null);
  const canUpload = Boolean(activeSource && (isProfileReady || hasMigrationJob));

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <MigrationStatusSync />
      <View style={[styles.sourceSelector, { backgroundColor: colors.background }]}>
        <MigrationSourceSelector
          value={activeSource}
          onChange={(source) => {
            if (source === activeSource) return;
            if (hasMigrationJob && !state.isProcessing) dispatch(resetMigration());
            setSelectedSource(source);
            setIsProfileReady(false);
          }}
          disabled={state.isProcessing}
        />
      </View>
      <KeyboardAwareScrollView
        testID="migration-profile-scroll-view"
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={styles.instructions}>
            {activeSource && <MigrationInstructions copy={copy} source={activeSource} />}
          </View>
          {activeSource && !hasMigrationJob && !isProfileReady && !isProfileLoading && (
            <View style={styles.profileBlock}>
              <MigrationProfileForm
                profile={profile}
                isLoading={isProfileLoading}
                copy={copy}
                onReady={() => setIsProfileReady(true)}
              />
            </View>
          )}
          {canUpload && (
            <View style={styles.migrationBlock}>
              <MigrationStatus
                state={state}
                copy={copy}
                isProcessing={state.isProcessing}
                isCancelAvailable={isCancelAvailable || state.job?.status === 'uploading'}
                isForegroundUploadSession={isForegroundUploadSession}
                source={activeSource ?? MIGRATION_SOURCES.strava}
                onChooseArchive={(source) => handleChooseArchive(source ?? activeSource ?? MIGRATION_SOURCES.strava)}
                onCancel={handleCancel}
                onDismissError={() => dispatch(resetMigration())}
              />
            </View>
          )}
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  container: {
    alignSelf: 'center',
    maxWidth: 620,
    width: '100%',
  },
  instructions: {
    gap: 14,
    marginBottom: 16,
  },
  sourceSelector: {
    alignSelf: 'center',
    maxWidth: 620,
    paddingHorizontal: 16,
    paddingTop: 10,
    width: '100%',
  },
  profileBlock: { marginBottom: 16 },
  migrationBlock: {
    width: '100%',
  },
});
