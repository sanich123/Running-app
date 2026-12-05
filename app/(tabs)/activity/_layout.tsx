import { Stack } from 'expo-router';
import { useTheme } from 'react-native-paper';
import { ROUTES } from '@const/enums';

export default function ActivityStack() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: colors.background },
        headerStyle: { backgroundColor: colors.surfaceVariant },
      }}>
      <Stack.Screen
        name={ROUTES.index}
        options={{
          headerShown: true,
          headerTitle: '',
        }}
      />
    </Stack>
  );
}
