import { Pressable, View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Icon, Text, useTheme } from 'react-native-paper';
import { LANGUAGES, ROUTES } from '@const/enums';
import { useAppSelector } from '@R/typed-hooks';
import type { LocationConsentProps } from './types';

export default function LocationConsent({
  accepted,
  onChange,
  disabled = false,
  onDetailsPress,
}: LocationConsentProps) {
  const { colors } = useTheme();
  const { push } = useRouter();
  const { language } = useAppSelector(({ settings }) => settings);
  const isRussian = language === LANGUAGES.russian;
  const consentLabel = isRussian
    ? 'Даю согласие на обработку данных геолокации для записи тренировок.'
    : 'I give separate consent to process location data for workout recording.';

  return (
    <View style={styles.row}>
      <Pressable
        testID="location-consent-checkbox"
        accessibilityRole="checkbox"
        accessibilityLabel={consentLabel}
        accessibilityState={{ checked: accepted, disabled }}
        onPress={() => onChange(!accepted)}
        disabled={disabled}
        style={styles.checkboxTouchTarget}>
        <View
          testID="location-consent-checkbox-indicator"
          style={[
            styles.checkbox,
            {
              borderColor: disabled ? colors.onSurfaceDisabled : accepted ? colors.primary : colors.onSurfaceVariant,
              backgroundColor: accepted ? colors.primary : 'transparent',
            },
          ]}>
          {accepted ? <Icon source="check" size={18} color={colors.onPrimary} /> : null}
        </View>
      </Pressable>
      <Pressable
        testID="location-consent-label"
        accessible={false}
        onPress={() => onChange(!accepted)}
        disabled={disabled}
        style={styles.labelTouchTarget}>
        <Text variant="bodySmall" style={[styles.label, { color: colors.onSurface }]}>
          {`${consentLabel} `}
          <Text
            accessibilityRole="link"
            onPress={(event) => {
              event.stopPropagation();
              onDetailsPress?.();
              push(
                `/${isRussian ? ROUTES.locationConsent : ROUTES.locationConsentEnglish}` as Parameters<typeof push>[0],
              );
            }}
            style={{ color: colors.primary }}>
            {isRussian ? 'Подробнее' : 'Read the consent'}
          </Text>
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  checkboxTouchTarget: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
  labelTouchTarget: { flex: 1, justifyContent: 'center', minHeight: 48 },
  checkbox: { alignItems: 'center', borderRadius: 4, borderWidth: 2, height: 24, justifyContent: 'center', width: 24 },
  label: {
    lineHeight: 19,
  },
});
