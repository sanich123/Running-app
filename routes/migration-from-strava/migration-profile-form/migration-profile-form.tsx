import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, SegmentedButtons, Text, TextInput, useTheme } from 'react-native-paper';
import {
  PROFILE_INPUT_LIMITS,
  normalizeAgeInput,
  normalizeHeightInput,
  normalizeMaxHeartRateInput,
  normalizeRestingHeartRateInput,
  normalizeWeightInput,
} from '@const/input-limits';
import { useUpdateProfileByUserIdMutation } from '@R/services/profile/profile';
import { useAppSelector } from '@R/typed-hooks';
import { errorToast, getErrorMessageFromError } from '@S/error-toast/error-toast';
import { getProfileValues } from './utils';
import type { MigrationCopy } from '../const';
import type { ProfileValues } from './types';
import type { ProfileType } from '@S/card/types';

export default function MigrationProfileForm({
  profile,
  isLoading,
  copy,
  onReady,
}: {
  profile?: ProfileType | null;
  isLoading: boolean;
  copy: MigrationCopy;
  onReady: () => void;
}) {
  const { colors } = useTheme();
  const { userId } = useAppSelector(({ auth }) => auth);
  const [values, setValues] = useState<ProfileValues>(() => getProfileValues(profile));
  const [updateProfile, { isLoading: isSaving }] = useUpdateProfileByUserIdMutation();

  const setValue = (key: keyof ProfileValues, value: string) => {
    const normalize = {
      age: normalizeAgeInput,
      weight: normalizeWeightInput,
      height: normalizeHeightInput,
      restingHeartRate: normalizeRestingHeartRateInput,
      maxHeartRate: normalizeMaxHeartRateInput,
      gender: (input: string) => input,
    }[key];
    setValues((current) => ({ ...current, [key]: normalize(value) }));
  };

  const saveAndContinue = async () => {
    if (!userId) return errorToast(copy.saveProfileError, 'Не удалось определить пользователя');

    try {
      await updateProfile({
        id: userId,
        body: {
          age: values.age || undefined,
          weight: values.weight || undefined,
          height: values.height || undefined,
          restingHeartRate: values.restingHeartRate || undefined,
          maxHeartRate: values.maxHeartRate || undefined,
          gender: values.gender || undefined,
        },
      }).unwrap();
      onReady();
    } catch (error) {
      errorToast(copy.saveProfileError, getErrorMessageFromError(error));
    }
  };

  const isDisabled = isLoading || isSaving;

  return (
    <Card mode="contained" style={[styles.card, { backgroundColor: colors.surface }]}>
      <Card.Content style={styles.content}>
        <Text variant="titleMedium">{copy.profileTitle}</Text>
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          {copy.profileHint}
        </Text>

        <View style={styles.row}>
          <TextInput
            mode="outlined"
            label={copy.ageLabel}
            value={values.age}
            onChangeText={(value) => setValue('age', value)}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={PROFILE_INPUT_LIMITS.age}
            disabled={isDisabled}
            testID="migration-profile-age"
            style={styles.input}
          />
          <TextInput
            mode="outlined"
            label={copy.weightLabel}
            value={values.weight}
            onChangeText={(value) => setValue('weight', value)}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={PROFILE_INPUT_LIMITS.weight}
            disabled={isDisabled}
            testID="migration-profile-weight"
            style={styles.input}
          />
          <TextInput
            mode="outlined"
            label={copy.heightLabel}
            value={values.height}
            onChangeText={(value) => setValue('height', value)}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={PROFILE_INPUT_LIMITS.height}
            disabled={isDisabled}
            testID="migration-profile-height"
            style={styles.input}
          />
        </View>

        <View style={styles.row}>
          <TextInput
            mode="outlined"
            label={copy.restingHeartRateLabel}
            value={values.restingHeartRate}
            onChangeText={(value) => setValue('restingHeartRate', value)}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={PROFILE_INPUT_LIMITS.restingHeartRate}
            disabled={isDisabled}
            testID="migration-profile-resting-heart-rate"
            style={styles.input}
          />
          <TextInput
            mode="outlined"
            label={copy.maxHeartRateLabel}
            value={values.maxHeartRate}
            onChangeText={(value) => setValue('maxHeartRate', value)}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={PROFILE_INPUT_LIMITS.maxHeartRate}
            disabled={isDisabled}
            testID="migration-profile-max-heart-rate"
            style={styles.input}
          />
        </View>

        <View style={styles.gender}>
          <Text variant="labelLarge">{copy.genderLabel}</Text>
          <SegmentedButtons
            value={values.gender}
            onValueChange={(value) => setValue('gender', value)}
            buttons={[
              { value: 'male', label: copy.maleLabel, disabled: isDisabled },
              { value: 'female', label: copy.femaleLabel, disabled: isDisabled },
            ]}
            density="small"
          />
        </View>

        <Button
          mode="contained"
          onPress={() => void saveAndContinue()}
          loading={isSaving}
          disabled={isDisabled || !userId}
          testID="migration-profile-continue">
          {copy.saveProfile}
        </Button>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18 },
  content: { gap: 12 },
  row: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, minWidth: 0 },
  gender: { gap: 8 },
});
