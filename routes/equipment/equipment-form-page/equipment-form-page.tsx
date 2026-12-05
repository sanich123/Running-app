import { useState } from 'react';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Chip, Text, TextInput, useTheme } from 'react-native-paper';
import {
  useCreateEquipmentMutation,
  useGetEquipmentByIdQuery,
  useGetEquipmentQuery,
  useUpdateEquipmentMutation,
} from '@R/services/equipment/equipment';
import { useAppSelector } from '@R/typed-hooks';
import ErrorComponent from '@S/error-component/error-component';
import { errorToast } from '@S/error-toast/error-toast';
import SwitchRow from '@S/feedback/switch-row/switch-row';
import FullPageActivityLoader from '@S/full-page-activity-loader/full-page-activity-loader';
import { EQUIPMENT_BIKE_TYPE_OPTIONS, EQUIPMENT_BRAND_SUGGESTIONS, EQUIPMENT_COPY } from '../const';
import type { EquipmentBikeType, EquipmentType, UpdateEquipmentRequest } from '@R/services/equipment/types';

export default function EquipmentFormPage() {
  const { colors } = useTheme();
  const { back } = useRouter();
  const { id: gearIdParam, type: typeParam } = useLocalSearchParams<{
    id?: string | string[];
    type?: string | string[];
  }>();
  const gearId = Array.isArray(gearIdParam) ? gearIdParam[0] : gearIdParam;
  const requestedType = Array.isArray(typeParam) ? typeParam[0] : typeParam;
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = EQUIPMENT_COPY[language];
  const [createEquipment, { isLoading: isCreating }] = useCreateEquipmentMutation();
  const [updateEquipment, { isLoading: isUpdating }] = useUpdateEquipmentMutation();
  const { data: equipment, isLoading: isEquipmentLoading } = useGetEquipmentQuery();
  const {
    data: existingEquipment,
    isLoading: isExistingLoading,
    isError,
    error,
    refetch,
  } = useGetEquipmentByIdQuery(gearId ?? '', { skip: !gearId });
  const type: EquipmentType = existingEquipment?.type ?? (requestedType === 'bike' ? 'bike' : 'shoes');
  const isEditing = Boolean(gearId);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [bikeType, setBikeType] = useState<EquipmentBikeType>('city');
  const [initialDistance, setInitialDistance] = useState('0');
  const [distanceLimit, setDistanceLimit] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [initializedEquipmentId, setInitializedEquipmentId] = useState<string | null>(null);
  const [didSetInitialDefault, setDidSetInitialDefault] = useState(false);
  const isSaving = isCreating || isUpdating;

  if (existingEquipment && initializedEquipmentId !== existingEquipment.id) {
    setInitializedEquipmentId(existingEquipment.id);
    setName(existingEquipment.name ?? '');
    setBrand(existingEquipment.brand ?? '');
    setModel(existingEquipment.model ?? '');
    setBikeType(existingEquipment.bikeType ?? 'city');
    setInitialDistance(String(existingEquipment.initialDistanceMeters / 1000));
    setDistanceLimit(
      existingEquipment.distanceLimitMeters === null ? '' : String(existingEquipment.distanceLimitMeters / 1000),
    );
    setIsDefault(existingEquipment.isDefault);
  }

  if (!gearId && !didSetInitialDefault && !isEquipmentLoading && equipment) {
    setIsDefault(!equipment.some((item) => item.type === type && !item.retiredAt && item.isDefault));
    setDidSetInitialDefault(true);
  }

  const onSave = async () => {
    const initialDistanceKm = Number(initialDistance.replace(',', '.'));
    const distanceLimitKm = distanceLimit.trim() ? Number(distanceLimit.replace(',', '.')) : null;
    if (!Number.isFinite(initialDistanceKm) || initialDistanceKm < 0) {
      errorToast(copy.initialDistance);
      return;
    }
    if (distanceLimitKm !== null && (!Number.isFinite(distanceLimitKm) || distanceLimitKm <= 0)) {
      errorToast(copy.distanceLimit);
      return;
    }

    const body: UpdateEquipmentRequest = {
      name: name.trim() || null,
      brand: brand.trim() || null,
      model: model.trim() || null,
      ...(type === 'bike' ? { bikeType } : {}),
      initialDistanceMeters: initialDistanceKm * 1000,
      distanceLimitMeters: distanceLimitKm === null ? null : distanceLimitKm * 1000,
      isDefault,
    };

    try {
      if (gearId) {
        await updateEquipment({ id: gearId, body }).unwrap();
      } else {
        await createEquipment({ type, ...body }).unwrap();
      }
      back();
    } catch (saveError) {
      errorToast(isEditing ? copy.failedToUpdate : copy.failedToSave, saveError);
    }
  };

  if (isEditing && (isExistingLoading || !existingEquipment) && !isError) return <FullPageActivityLoader />;
  if (isError) return <ErrorComponent error={error ?? copy.failedToLoad} refetch={refetch} />;

  return (
    <>
      <Stack.Screen options={{ title: isEditing ? copy.edit : type === 'bike' ? copy.addBike : copy.addShoes }} />
      <KeyboardAwareScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}>
        <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {copy.formHint}
          </Text>
          <TextInput
            label={copy.name}
            value={name}
            onChangeText={setName}
            maxLength={128}
            mode="outlined"
            testID="equipment-name-input"
          />
          <TextInput
            label={copy.brand}
            value={brand}
            onChangeText={setBrand}
            maxLength={128}
            mode="outlined"
            autoCapitalize="words"
            testID="equipment-brand-input"
          />
          <ScrollView horizontal contentContainerStyle={styles.suggestions} showsHorizontalScrollIndicator={false}>
            {EQUIPMENT_BRAND_SUGGESTIONS[type].map((brandSuggestion) => (
              <Chip
                key={brandSuggestion}
                compact
                selected={brand === brandSuggestion}
                onPress={() => setBrand(brandSuggestion)}>
                {brandSuggestion}
              </Chip>
            ))}
          </ScrollView>
          <TextInput
            label={copy.model}
            value={model}
            onChangeText={setModel}
            maxLength={128}
            mode="outlined"
            autoCapitalize="words"
            testID="equipment-model-input"
          />
          {type === 'bike' ? (
            <View style={styles.bikeTypeGroup}>
              <Text variant="labelLarge">{copy.bikeType}</Text>
              <View style={styles.bikeTypeOptions}>
                {EQUIPMENT_BIKE_TYPE_OPTIONS.map((option) => (
                  <Chip key={option} selected={bikeType === option} onPress={() => setBikeType(option)}>
                    {copy.bikeTypes[option]}
                  </Chip>
                ))}
              </View>
            </View>
          ) : null}
          <TextInput
            label={copy.initialDistance}
            value={initialDistance}
            onChangeText={setInitialDistance}
            onFocus={() => {
              if (initialDistance === '0') setInitialDistance('');
            }}
            onBlur={() => {
              if (!initialDistance.trim()) setInitialDistance('0');
            }}
            keyboardType="decimal-pad"
            mode="outlined"
            testID="equipment-initial-distance-input"
          />
          <TextInput
            label={copy.distanceLimit}
            value={distanceLimit}
            onChangeText={setDistanceLimit}
            keyboardType="decimal-pad"
            mode="outlined"
            testID="equipment-distance-limit-input"
          />
          <SwitchRow
            label={copy.defaultGear}
            value={isDefault}
            onValueChange={setIsDefault}
            disabled={Boolean(existingEquipment?.retiredAt)}
            testID="equipment-default-switch"
          />
          {existingEquipment?.retiredAt ? (
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {copy.retiredNote}
            </Text>
          ) : null}
          <Button
            mode="contained"
            loading={isSaving}
            disabled={isSaving}
            onPress={() => void onSave()}
            testID="equipment-save-button">
            {isSaving ? copy.saving : copy.save}
          </Button>
        </View>
      </KeyboardAwareScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: 12, padding: 12 },
  formCard: { borderRadius: 16, borderWidth: 1, gap: 14, padding: 16 },
  suggestions: { gap: 8, paddingRight: 8 },
  bikeTypeGroup: { gap: 10 },
  bikeTypeOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
