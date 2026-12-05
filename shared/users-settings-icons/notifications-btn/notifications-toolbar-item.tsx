import { Pressable, StyleSheet, View } from 'react-native';
import { Badge, Icon, useTheme } from 'react-native-paper';
import { getHeaderIconSource, HEADER_ICON_SIZE } from '@S/header-icon-source';
import { NOTIFICATIONS_OVERFLOW_LABEL } from './const';

export default function NotificationsToolbarItem({
  unreadCount,
  accessibilityLabel,
  onPress,
}: {
  unreadCount: number;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={styles.button}
      testID="notificationsToolbarItem">
      <View pointerEvents="none" style={styles.contents}>
        <Icon
          source={getHeaderIconSource('bell-outline', 'bell', colors.onSurface)}
          color={colors.onSurface}
          size={HEADER_ICON_SIZE}
        />
        {unreadCount > 0 ? (
          <Badge
            testID="notificationsBadge"
            size={16}
            style={[styles.badge, { backgroundColor: colors.primary, color: colors.onPrimary }]}
            visible>
            {unreadCount > 99 ? NOTIFICATIONS_OVERFLOW_LABEL : unreadCount}
          </Badge>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', height: 36, justifyContent: 'center', width: 36 },
  contents: { alignItems: 'center', height: '100%', justifyContent: 'center', position: 'relative', width: '100%' },
  badge: { position: 'absolute', right: 0, top: -1 },
});
