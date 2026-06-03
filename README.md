# CityLife

Super app urbana inteligente para el Chocó, Colombia. MVP offline-first construido con React Native, Expo Router y TypeScript.

## Stack

- **React Native** + **Expo SDK 52**
- **Expo Router** — navegación basada en archivos
- **TypeScript** — tipado estricto
- **Zustand** — estado global (auth, tema)
- **React Native Paper** — componentes Material Design 3
- **NativeWind** — utilidades Tailwind
- **React Hook Form** + **Zod** — formularios y validación
- **React Native Maps** — mapa inteligente
- **AsyncStorage** — persistencia local
- **Lucide Icons** — iconografía premium

## Arquitectura

```
CityLife/
├── app/                    # Rutas Expo Router
│   ├── (auth)/             # Login, registro
│   ├── (tabs)/             # Bottom navigation
│   ├── splash.tsx
│   └── onboarding.tsx
├── src/
│   ├── components/         # UI reutilizable
│   ├── features/           # Módulos por dominio
│   ├── store/              # Zustand stores
│   ├── theme/              # Design system
│   ├── data/               # Mock data local
│   ├── services/           # AsyncStorage, etc.
│   └── ...
```

## Pantallas

| Pantalla | Descripción |
|----------|-------------|
| Splash | Animación de marca con gradiente premium |
| Onboarding | 3 slides del Chocó con imágenes reales |
| Login / Registro | Formularios validados con Zod |
| Home Dashboard | Dashboard principal con alertas, turismo, eventos |
| Explorar | Categorías de servicios urbanos |
| Mapa Inteligente | Mapa con filtros y marcadores locales |
| Wallet | Tarjetas estilo Revolut + movimientos |
| Perfil | Perfil con modo oscuro y configuración |

## Identidad visual

| Token | Valor |
|-------|-------|
| Primario | `#0057FF` |
| Secundario | `#00C2FF` |
| Éxito | `#00C853` |
| Advertencia | `#FFB300` |
| Emergencia | `#FF3D00` |
| Fondo claro | `#F8FAFC` |
| Fondo oscuro | `#0F172A` |

## Inicio rápido

```bash
cd CityLife
npm install
npx expo start
```

## Mapas

Configura tu API key de Google Maps en `app.json` bajo `ios.config` y `android.config`.

## Modo offline

Todos los datos provienen de `src/data/mockData.ts` y se persisten con AsyncStorage. No requiere backend ni servicios cloud.

## Próximos pasos

- [ ] Módulos de features: seguridad, movilidad, turismo, marketplace, eventos, gobierno, CityAI
- [ ] SQLite para cache avanzada
- [ ] Animaciones de transición entre módulos
- [ ] Assets locales del Chocó

---

**CityLife** — Tu ciudad inteligente en el Chocó.
