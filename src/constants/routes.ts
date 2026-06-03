export const PANEL_ROUTES = {
  root: '/(panel)',
  entidades: '/(panel)/entidades',
  operaciones: '/(panel)/operaciones',
  seguridad: '/(panel)/seguridad',
  emergencias: '/(panel)/emergencias',
} as const;

export const MODULE_ROUTES = {
  seguridad: '/(modules)/seguridad',
  emergencia: '/(modules)/seguridad?emergency=1',
  movilidad: '/(modules)/movilidad',
  turismo: '/(modules)/turismo',
  eventos: '/(modules)/eventos',
  marketplace: '/(modules)/marketplace',
  carrito: '/(modules)/carrito',
  gobierno: '/(modules)/gobierno',
  cityai: '/(modules)/cityai',
  chat: '/(modules)/chat',
  chatTab: '/(tabs)/chat',
  mapTab: '/(tabs)/map',
  miTienda: '/(modules)/mi-tienda',
  wallet: '/(modules)/wallet',
  notificaciones: '/(modules)/notificaciones',
  seguridadPrivacidad: '/(modules)/seguridad-privacidad',
  metodosPago: '/(modules)/metodos-pago',
  configuracion: '/(modules)/configuracion',
  ayuda: '/(modules)/ayuda',
  misPublicaciones: '/(modules)/mis-publicaciones',
  usuariosBloqueados: '/(modules)/usuarios-bloqueados',
} as const;

export const getModuleRoute = (route: string): string => {
  if (route.startsWith('/(modules)')) return route;
  const key = route.replace('/', '') as keyof typeof MODULE_ROUTES;
  return MODULE_ROUTES[key] ?? route;
};
