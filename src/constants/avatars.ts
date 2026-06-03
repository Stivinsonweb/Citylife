import { PresetAvatar } from '@/types/chocoImages';

export interface PresetAvatarItem extends PresetAvatar {}

/** Avatares predefinidos — estilo Chocó / Pacífico */
export const PRESET_AVATARS: PresetAvatarItem[] = [
  { id: 'pacific-blue', label: 'Pacífico', uri: 'https://api.dicebear.com/7.x/personas/png?seed=PacificBlue&backgroundColor=0057ff' },
  { id: 'atrato-green', label: 'Atrato', uri: 'https://api.dicebear.com/7.x/personas/png?seed=AtratoGreen&backgroundColor=00c853' },
  { id: 'nuqui-coral', label: 'Nuquí', uri: 'https://api.dicebear.com/7.x/personas/png?seed=NuquiCoral&backgroundColor=ff6b6b' },
  { id: 'quibdo-gold', label: 'Quibdó', uri: 'https://api.dicebear.com/7.x/personas/png?seed=QuibdoGold&backgroundColor=ffb300' },
  { id: 'choco-purple', label: 'Chocó', uri: 'https://api.dicebear.com/7.x/personas/png?seed=ChocoPurple&backgroundColor=7c4dff' },
  { id: 'solano-teal', label: 'Solano', uri: 'https://api.dicebear.com/7.x/personas/png?seed=SolanoTeal&backgroundColor=00bcd4' },
  { id: 'capurganá-rose', label: 'Capurganá', uri: 'https://api.dicebear.com/7.x/personas/png?seed=CapurganaRose&backgroundColor=f06292' },
  { id: 'istmina-slate', label: 'Istmina', uri: 'https://api.dicebear.com/7.x/personas/png?seed=IstminaSlate&backgroundColor=607d8b' },
  { id: 'condoto-orange', label: 'Condoto', uri: 'https://api.dicebear.com/7.x/personas/png?seed=CondotoOrange&backgroundColor=ff9100' },
  { id: 'bojaya-indigo', label: 'Bojayá', uri: 'https://api.dicebear.com/7.x/personas/png?seed=BojayaIndigo&backgroundColor=3f51b5' },
  { id: 'tado-lime', label: 'Tadó', uri: 'https://api.dicebear.com/7.x/personas/png?seed=TadoLime&backgroundColor=8bc34a' },
  { id: 'acandi-cyan', label: 'Acandí', uri: 'https://api.dicebear.com/7.x/personas/png?seed=AcandiCyan&backgroundColor=26c6da' },
];

export const DEFAULT_AVATAR_URI = PRESET_AVATARS[0].uri;

export const GUEST_AVATAR_URI = 'https://api.dicebear.com/7.x/bottts/png?seed=GuestChoco&backgroundColor=334155';
