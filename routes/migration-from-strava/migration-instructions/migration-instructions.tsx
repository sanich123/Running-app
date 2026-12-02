import { MaterialDesignIcons as MaterialCommunityIcons } from '@react-native-vector-icons/material-design-icons/static';
import { Linking, Pressable, View, StyleSheet } from 'react-native';
import { Link } from 'expo-router';
import { Card, Text, useTheme } from 'react-native-paper';
import { ROUTES } from '@const/enums';
import { useAppSelector } from '@R/typed-hooks';
import { getMigrationSource, MIGRATION_SOURCES } from '@U/migration-strava/sources';
import { MIGRATION_SOURCE_INSTRUCTIONS } from '../const';
import { removeStepNumber } from '../utils';
import type { MigrationCopy } from '../const';
import type { MigrationSource } from '@U/migration-strava/sources';

export default function MigrationInstructions({
  copy,
  source = MIGRATION_SOURCES.strava,
}: {
  copy: MigrationCopy;
  source?: MigrationSource;
}) {
  const { colors } = useTheme();
  const { language } = useAppSelector(({ settings }) => settings);
  const sourceDetails = getMigrationSource(source);
  const sourceCopy = MIGRATION_SOURCE_INSTRUCTIONS[language][source];
  const steps =
    source === MIGRATION_SOURCES.strava
      ? [copy.archiveToEmail, copy.whereToUpload]
      : [sourceCopy.requestArchive, sourceCopy.prepareArchive];

  return (
    <>
      <Card style={[styles.card, { backgroundColor: colors.surface }]} mode="contained">
        <Card.Content>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            {copy.howItWorks}
          </Text>
          <View style={styles.step}>
            <View style={[styles.stepNumber, { backgroundColor: colors.primaryContainer }]}>
              <Text variant="labelLarge" style={{ color: colors.primary }}>
                1
              </Text>
            </View>
            <Pressable
              onPress={() => {
                void Linking.openURL(sourceDetails.instructionsUrl);
              }}
              testID="migration-export-instructions"
              accessibilityRole="link"
              style={styles.externalLink}>
              <Text variant="bodyMedium" style={[styles.stepText, { color: colors.primary }]}>
                {removeStepNumber(source === MIGRATION_SOURCES.strava ? copy.moreInfo : sourceCopy.moreInfo)}
              </Text>
            </Pressable>
          </View>
          {steps.map((step, index) => (
            <View key={step} style={styles.step}>
              <View style={[styles.stepNumber, { backgroundColor: colors.primaryContainer }]}>
                <Text variant="labelLarge" style={{ color: colors.primary }}>
                  {index + 2}
                </Text>
              </View>
              <Text variant="bodyMedium" style={styles.stepText}>
                {removeStepNumber(step)}
              </Text>
            </View>
          ))}
        </Card.Content>
      </Card>

      {source !== MIGRATION_SOURCES.strava && (
        <View style={[styles.notice, { backgroundColor: colors.secondaryContainer }]}>
          <MaterialCommunityIcons name="flask-outline" size={22} color={colors.secondary} />
          <Text variant="bodyMedium" style={{ color: colors.onSecondaryContainer, flex: 1 }}>
            {copy.docsOnly}
          </Text>
        </View>
      )}

      <View style={[styles.notice, { backgroundColor: colors.tertiaryContainer }]}>
        <MaterialCommunityIcons name="information-outline" size={22} color={colors.tertiary} />
        <Text variant="bodyMedium" style={{ color: colors.onTertiaryContainer, flex: 1 }}>
          {source === MIGRATION_SOURCES.strava ? `${copy.removeMedia} ` : ''}
          {copy.processUnZipping} {copy.wifiConnection} {copy.serverResponseTime}
        </Text>
      </View>

      <View style={[styles.notice, { backgroundColor: colors.secondaryContainer }]}>
        <MaterialCommunityIcons name="file-alert-outline" size={22} color={colors.secondary} />
        <Text variant="bodyMedium" style={{ color: colors.onSecondaryContainer, flex: 1 }}>
          {copy.archiveLimit}
          <Link href={`/${ROUTES.feedback}`} testID="migration-feedback-link" style={{ color: colors.primary }}>
            {copy.feedbackLink}
          </Link>
          .
        </Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
  },
  sectionTitle: {
    marginBottom: 14,
  },
  step: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  stepNumber: {
    alignItems: 'center',
    borderRadius: 10,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  stepText: {
    flex: 1,
    lineHeight: 20,
  },
  externalLink: { flex: 1 },
  notice: {
    alignItems: 'flex-start',
    borderRadius: 16,
    flexDirection: 'row',
    gap: 10,
    padding: 14,
  },
});
