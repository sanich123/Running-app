import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Menu, Text } from 'react-native-paper';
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
  const [isOpen, setIsOpen] = useState(false);
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = SOURCE_SELECTOR_COPY[language];
  const selectedSource = value ? getMigrationSource(value) : null;

  return (
    <View style={styles.wrapper}>
      <Text variant="labelLarge">{copy.label}</Text>
      <Menu
        visible={isOpen}
        onDismiss={() => setIsOpen(false)}
        anchor={
          <Button
            mode="outlined"
            onPress={() => setIsOpen(true)}
            disabled={disabled}
            accessibilityLabel={copy.label}
            testID="migration-source-picker"
            contentStyle={styles.buttonContent}
            style={styles.button}
            icon="chevron-down">
            {selectedSource?.label ?? copy.placeholder}
          </Button>
        }>
        {MIGRATION_SOURCE_OPTIONS.map((source) => (
          <Menu.Item
            key={source.id}
            title={source.label}
            onPress={() => {
              setIsOpen(false);
              onChange(source.id);
            }}
            leadingIcon={value === source.id ? 'check' : undefined}
            testID={`migration-source-${source.id}`}
          />
        ))}
      </Menu>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  button: { borderRadius: 14 },
  buttonContent: { flexDirection: 'row-reverse', justifyContent: 'space-between', minHeight: 48 },
});
