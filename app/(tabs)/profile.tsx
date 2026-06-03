import React from 'react';
import { View, Text, StyleSheet, Pressable, Switch } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ChevronRight, Bell, Shield, Moon, HelpCircle, LogOut, Settings, CreditCard, Store, FileText,
  Building2, Flame, ShoppingBag, UserX,
} from 'lucide-react-native';
import { router, Href } from 'expo-router';
import { ScreenLayout } from '@/components/layouts/ScreenLayout';
import { AvatarSelector } from '@/components/common/AvatarSelector';
import { GuestBanner } from '@/components/common/GuestBanner';
import { useTheme, useRequireAuth } from '@/hooks';
import { useAuthStore, useThemeStore, useNotificationStore } from '@/store';
import { usePostsStore } from '@/store/postsStore';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { MODULE_ROUTES, PANEL_ROUTES } from '@/constants/routes';
import { UserType } from '@/types';
import { getRoleLabel, isStaffRole, isGuestUser } from '@/utils/roles';
import { friendsService } from '@/services/friendsService';

const GUEST_ALLOWED_ROUTES: string[] = [
  MODULE_ROUTES.marketplace,
  MODULE_ROUTES.ayuda,
];

type ProfileMenuItem = {
  icon: typeof FileText;
  label: string;
  route: string;
  roles?: UserType[];
  merchantOnly?: boolean;
  citizenAppOnly?: boolean;
};

const menuItems: ProfileMenuItem[] = [
  { icon: Shield, label: 'Panel de gobierno', route: PANEL_ROUTES.entidades, roles: ['superadmin'] },
  { icon: Building2, label: 'Operaciones municipales', route: PANEL_ROUTES.operaciones, roles: ['superadmin', 'admin'] },
  { icon: Shield, label: 'Centro de seguridad', route: PANEL_ROUTES.seguridad, roles: ['policia'] },
  { icon: Flame, label: 'Centro de emergencias', route: PANEL_ROUTES.emergencias, roles: ['bombero'] },
  { icon: ShoppingBag, label: 'Comercios', route: MODULE_ROUTES.marketplace },
  { icon: FileText, label: 'Mis publicaciones', route: MODULE_ROUTES.misPublicaciones, citizenAppOnly: true },
  { icon: UserX, label: 'Usuarios bloqueados', route: MODULE_ROUTES.usuariosBloqueados, citizenAppOnly: true },
  { icon: Store, label: 'Mi tienda', route: MODULE_ROUTES.miTienda, merchantOnly: true },
  { icon: Bell, label: 'Notificaciones', route: MODULE_ROUTES.notificaciones },
  { icon: Shield, label: 'Seguridad y privacidad', route: MODULE_ROUTES.seguridadPrivacidad },
  { icon: CreditCard, label: 'Métodos de pago', route: MODULE_ROUTES.metodosPago, citizenAppOnly: true },
  { icon: Settings, label: 'Configuración', route: MODULE_ROUTES.configuracion },
  { icon: HelpCircle, label: 'Centro de ayuda', route: MODULE_ROUTES.ayuda },
];

export default function ProfileScreen() {
  const { colors, shadows } = useTheme();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const { requireAuth } = useRequireAuth();
  const colorScheme = useThemeStore((s) => s.colorScheme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const myPosts = usePostsStore((s) => s.myPosts);
  const loadMyPosts = usePostsStore((s) => s.loadMyPosts);
  const [friendCount, setFriendCount] = React.useState(0);

  React.useEffect(() => {
    if (user) loadMyPosts(user.id);
  }, [user, loadMyPosts]);

  React.useEffect(() => {
    if (!user || isGuestUser(user)) {
      setFriendCount(0);
      return;
    }
    void friendsService.getFriendIds(user.id).then((ids) => setFriendCount(ids.length));
  }, [user]);

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  if (!user) return null;

  const isGuest = isGuestUser(user);

  const openMenuRoute = (label: string, route: string) => {
    if (isGuest && !GUEST_ALLOWED_ROUTES.includes(route)) {
      requireAuth(`acceder a ${label.toLowerCase()}`);
      return;
    }
    router.push(route as Href);
  };

  return (
    <ScreenLayout scrollable>
      <LinearGradient
        colors={colorScheme === 'dark' ? ['#1E293B', '#0F172A'] : ['#0057FF', '#00C2FF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.avatarWrap}>
          {user.avatar ? (
            <Image source={{ uri: user.avatar }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={[styles.avatar, styles.initials]}>
              <Text style={[Typography.headlineLarge, { color: '#FFF' }]}>{user.name.charAt(0)}</Text>
            </View>
          )}
        </View>
        <Text style={[Typography.headlineLarge, { color: '#FFF' }]}>{user.name}</Text>
        <Text style={[Typography.bodyMedium, { color: 'rgba(255,255,255,0.85)' }]}>
          {isGuest ? 'Explorando sin cuenta' : `${user.username ? `@${user.username} · ` : ''}${user.email}`} · {getRoleLabel(user.userType)}
        </Text>
        <View style={styles.stats}>
          {!isStaffRole(user.userType) && !isGuest && (
            <>
              <Pressable style={styles.stat} onPress={() => router.push(MODULE_ROUTES.misPublicaciones as Href)}>
                <Text style={[Typography.titleLarge, { color: '#FFF' }]}>{myPosts.length}</Text>
                <Text style={[Typography.labelMedium, { color: 'rgba(255,255,255,0.7)' }]}>Publicaciones</Text>
              </Pressable>
              <View style={[styles.statDivider, { backgroundColor: 'rgba(255,255,255,0.2)' }]} />
              <View style={styles.stat}>
                <Text style={[Typography.titleLarge, { color: '#FFF' }]}>{friendCount}</Text>
                <Text style={[Typography.labelMedium, { color: 'rgba(255,255,255,0.7)' }]}>Amigos</Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: 'rgba(255,255,255,0.2)' }]} />
            </>
          )}
          <View style={styles.stat}>
            <Text style={[Typography.titleLarge, { color: '#FFF' }]}>{user.city}</Text>
            <Text style={[Typography.labelMedium, { color: 'rgba(255,255,255,0.7)' }]}>Ciudad</Text>
          </View>
        </View>
      </LinearGradient>

      {isGuest && <GuestBanner compact />}

      {!isGuest && (
        <View style={[styles.avatarCard, { backgroundColor: colors.card }, shadows.sm]}>
          <AvatarSelector
            value={user.avatar}
            name={user.name}
            previewSize={72}
            onChange={(uri) => updateProfile({ avatar: uri })}
          />
        </View>
      )}

      <View style={[styles.themeCard, { backgroundColor: colors.card }, shadows.sm]}>
        <View style={styles.themeRow}>
          <Moon size={22} color={colors.primary} strokeWidth={2} />
          <Text style={[Typography.titleMedium, { color: colors.text, marginLeft: Spacing.md, flex: 1 }]}>
            Modo oscuro
          </Text>
          <Switch
            value={colorScheme === 'dark'}
            onValueChange={toggleTheme}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFF"
          />
        </View>
      </View>

      <View style={[styles.menu, { backgroundColor: colors.card }, shadows.sm]}>
        {menuItems
          .filter((item) => {
            if (item.merchantOnly && user.userType !== 'comerciante') return false;
            if (item.citizenAppOnly && (isStaffRole(user.userType) || isGuest)) return false;
            if (item.roles && !item.roles.includes(user.userType)) return false;
            if (isGuest && item.roles) return false;
            return true;
          })
          .map(({ icon: Icon, label, route }) => (
            <Pressable key={label} onPress={() => openMenuRoute(label, route)} style={styles.menuItem}>
              <Icon size={20} color={colors.textSecondary} strokeWidth={2} />
              <Text style={[Typography.bodyLarge, { color: colors.text, flex: 1, marginLeft: Spacing.md }]}>
                {label}
              </Text>
              {label === 'Notificaciones' && unreadCount > 0 && (
                <View style={styles.menuBadge}>
                  <Text style={styles.menuBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              )}
              <ChevronRight size={18} color={colors.textMuted} />
            </Pressable>
          ))}
      </View>

      <Pressable onPress={handleLogout} style={[styles.logout, { backgroundColor: 'rgba(255,61,0,0.08)' }]}>
        <LogOut size={20} color={colors.emergency} strokeWidth={2} />
        <Text style={[Typography.labelLarge, { color: colors.emergency, marginLeft: Spacing.sm }]}>
          {isGuest ? 'Salir de modo invitado' : 'Cerrar sesión'}
        </Text>
      </Pressable>
      <View style={{ height: 100 }} />
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  hero: {
    padding: Spacing.xl,
    paddingTop: Spacing['3xl'],
    alignItems: 'center',
    borderBottomLeftRadius: BorderRadius.xl,
    borderBottomRightRadius: BorderRadius.xl,
  },
  avatarWrap: { marginBottom: Spacing.lg },
  avatar: { width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: 'rgba(255,255,255,0.3)' },
  initials: { backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', marginTop: Spacing.xl, alignItems: 'center' },
  stat: { alignItems: 'center', paddingHorizontal: Spacing.lg },
  statDivider: { width: 1, height: 32 },
  themeCard: {
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  avatarCard: {
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
  },
  themeRow: { flexDirection: 'row', alignItems: 'center' },
  menu: {
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.lg,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(148,163,184,0.15)',
  },
  menuBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FF3D00',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginRight: Spacing.sm,
  },
  menuBadgeText: {
    color: '#FFF',
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.xl,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
});
