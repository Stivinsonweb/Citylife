import { Stack } from 'expo-router';

export default function PanelLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="entidades" />
      <Stack.Screen name="operaciones" />
      <Stack.Screen name="seguridad" />
      <Stack.Screen name="emergencias" />
    </Stack>
  );
}
