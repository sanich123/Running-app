import { Button, HStack, Host, Image, Menu, Text } from '@expo/ui/swift-ui';
import {
  accessibilityLabel as accessibilityLabelModifier,
  disabled as disabledModifier,
  foregroundStyle,
} from '@expo/ui/swift-ui/modifiers';
import { useTheme } from 'react-native-paper';
import { useAppSelector } from '@R/typed-hooks';
import { getMigrationSource, MIGRATION_SOURCE_OPTIONS } from '@U/migration-strava/sources';
import { SOURCE_SELECTOR_COPY } from '../const';
import type { MigrationSource } from '@U/migration-strava/sources';

export default function MigrationSourceSelector({
  value,
  onChange,
  disabled = false,
}: {
  value: MigrationSource | null;
  onChange: (source: MigrationSource) => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = SOURCE_SELECTOR_COPY[language];
  const selectedSource = value ? getMigrationSource(value) : null;
  const selectedLabel = selectedSource?.label ?? copy.placeholder;

  return (
    <Host matchContents seedColor={colors.primary}>
      <Menu
        label={
          <HStack
            spacing={6}
            modifiers={[
              accessibilityLabelModifier(`${copy.label}: ${selectedLabel}`),
              foregroundStyle(colors.primary),
            ]}>
            <Text>{selectedLabel}</Text>
            <Image systemName="chevron.down" size={14} color={colors.primary} />
          </HStack>
        }
        modifiers={disabled ? [disabledModifier(true)] : undefined}
        testID="migration-source-picker">
        {MIGRATION_SOURCE_OPTIONS.map((source) => (
          <Button
            key={source.id}
            label={source.label}
            systemImage={value === source.id ? 'checkmark' : undefined}
            testID={`migration-source-${source.id}`}
            onPress={() => onChange(source.id)}
          />
        ))}
      </Menu>
    </Host>
  );
}
