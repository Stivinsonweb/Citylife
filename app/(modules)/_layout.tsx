import { Stack } from 'expo-router';

export default function ModulesLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="seguridad" />
      <Stack.Screen name="movilidad" />
      <Stack.Screen name="turismo" />
      <Stack.Screen name="eventos" />
      <Stack.Screen name="marketplace" />
      <Stack.Screen name="gobierno" />
      <Stack.Screen name="cityai" />
      <Stack.Screen name="wallet" />
      <Stack.Screen name="notificaciones" />
      <Stack.Screen name="seguridad-privacidad" />
      <Stack.Screen name="metodos-pago" />
      <Stack.Screen name="configuracion" />
      <Stack.Screen name="ayuda" />
      <Stack.Screen name="chat/index" />
      <Stack.Screen name="chat/[id]" />
      <Stack.Screen name="mi-tienda" />
      <Stack.Screen name="mis-publicaciones" />
      <Stack.Screen name="usuarios-bloqueados" />
      <Stack.Screen name="usuario/[id]" />
    </Stack>
  );
}
