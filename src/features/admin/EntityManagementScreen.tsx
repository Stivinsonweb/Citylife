import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Alert } from 'react-native';
import { router, Href } from 'expo-router';
import {
  Shield, Flame, Store, User as UserIcon, Building2, ChevronRight, Users, ToggleLeft,
} from 'lucide-react-native';
import { Image } from 'expo-image';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { FormInput } from '@/components/forms/FormInput';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { AvatarPicker } from '@/components/common/AvatarPicker';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { authService } from '@/services/authService';
import { merchantService } from '@/services/merchantService';
import { ManagedUserType, User as AppUser } from '@/types';
import { MANAGED_ROLES, ROLE_LABELS } from '@/constants/roles';
import { getRoleLabel } from '@/utils/roles';
import { MODULE_ROUTES, PANEL_ROUTES } from '@/constants/routes';
import { DEFAULT_CITY } from '@/constants';

const ROLE_ICONS: Record<ManagedUserType, typeof UserIcon> = {
  admin: Building2,
  policia: Shield,
  bombero: Flame,
  comerciante: Store,
  ciudadano: UserIcon,
};

export const EntityManagementScreen: React.FC = () => {
  const { colors, shadows } = useTheme();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<ManagedUserType>('admin');
  const [form, setForm] = useState({
    name: '',
    email: '',
    username: '',
    phone: '',
    city: DEFAULT_CITY,
    password: '',
    badge: '',
    department: '',
    avatar: undefined as string | undefined,
  });

  const loadUsers = useCallback(async () => {
    const list = await authService.listManagedUsers();
    setUsers(list);
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const updateField = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleCreate = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.password.trim()) {
      Alert.alert('Datos incompletos', 'Nombre, correo y contraseña son obligatorios.');
      return;
    }
    setLoading(true);
    try {
      await authService.createEntity({
        name: form.name,
        email: form.email,
        username: form.username || undefined,
        phone: form.phone || '3000000000',
        city: form.city,
        password: form.password,
        userType: selectedRole,
        badge: form.badge || undefined,
        department: form.department || undefined,
        avatar: form.avatar,
      });
      if (selectedRole === 'comerciante') {
        const created = await authService.findByEmail(form.email);
        if (created) {
          await merchantService.saveStore({
            userId: created.id,
            storeName: `${form.name.trim()} · Tienda`,
            description: 'Negocio local en CityLife',
            address: form.city,
            latitude: 5.6944,
            longitude: -76.6581,
            products: [],
          });
        }
      }
      Alert.alert('Entidad creada', `${getRoleLabel(selectedRole)} registrado correctamente.`);
      setForm({
        name: '',
        email: '',
        username: '',
        phone: '',
        city: DEFAULT_CITY,
        password: '',
        badge: '',
        department: '',
        avatar: undefined,
      });
      await loadUsers();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'No se pudo crear la entidad.');
    } finally {
      setLoading(false);
    }
  };

  const toggleActive = async (user: AppUser) => {
    const next = user.active === false;
    await authService.setUserActive(user.id, next);
    await loadUsers();
  };

  return (
    <RoleGuard allowed={['superadmin']}>
      <ModuleScreen
        title="Panel de gobierno"
        subtitle="Gestiona entidades: administradores, policía, bomberos y más"
      >
        <View style={[styles.statsRow, { paddingHorizontal: Spacing.xl }]}>
          <Pressable
            style={[styles.statCard, { backgroundColor: colors.card }, shadows.sm]}
            onPress={() => router.push(PANEL_ROUTES.operaciones as Href)}
          >
            <Building2 size={22} color={colors.primary} />
            <Text style={[Typography.titleMedium, { color: colors.text, marginTop: 8 }]}>Operaciones</Text>
          </Pressable>
          <View style={[styles.statCard, { backgroundColor: colors.card }, shadows.sm]}>
            <Users size={22} color={colors.secondary} />
            <Text style={[Typography.titleLarge, { color: colors.text, marginTop: 8 }]}>{users.length}</Text>
            <Text style={[Typography.labelMedium, { color: colors.textMuted }]}>Entidades</Text>
          </View>
        </View>

        <Text style={[Typography.headlineMedium, styles.sectionTitle, { color: colors.text }]}>
          Crear entidad
        </Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.roleRow}>
          {MANAGED_ROLES.map((role) => {
            const Icon = ROLE_ICONS[role];
            const active = selectedRole === role;
            return (
              <Pressable
                key={role}
                onPress={() => setSelectedRole(role)}
                style={[
                  styles.roleChip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Icon size={16} color={active ? '#FFF' : colors.textSecondary} />
                <Text style={[Typography.labelMedium, { color: active ? '#FFF' : colors.text, marginLeft: 6 }]}>
                  {ROLE_LABELS[role]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={[styles.form, { backgroundColor: colors.card }, shadows.sm]}>
          <View style={styles.avatarRow}>
            <AvatarPicker
              uri={form.avatar}
              name={form.name || 'Entidad'}
              size={80}
              onChange={(uri) => setForm((prev) => ({ ...prev, avatar: uri }))}
            />
          </View>
          <FormInput label="Nombre completo" placeholder="Nombre" value={form.name} onChangeText={(v) => updateField('name', v)} />
          <FormInput label="Correo" placeholder="correo@entidad.gov.co" value={form.email} onChangeText={(v) => updateField('email', v)} autoCapitalize="none" />
          <FormInput label="Usuario (opcional)" placeholder="usuario.login" value={form.username} onChangeText={(v) => updateField('username', v)} autoCapitalize="none" />
          <FormInput label="Teléfono" placeholder="3001234567" value={form.phone} onChangeText={(v) => updateField('phone', v)} keyboardType="phone-pad" />
          <FormInput label="Ciudad" placeholder="Tu ciudad" value={form.city} onChangeText={(v) => updateField('city', v)} />
          <FormInput label="Contraseña inicial" placeholder="Mínimo 6 caracteres" value={form.password} onChangeText={(v) => updateField('password', v)} secureTextEntry />
          {(selectedRole === 'policia' || selectedRole === 'bombero') && (
            <>
              <FormInput label="Placa / Código" placeholder="P-1024" value={form.badge} onChangeText={(v) => updateField('badge', v)} />
              <FormInput label="Dependencia" placeholder="Comisaría / Estación" value={form.department} onChangeText={(v) => updateField('department', v)} />
            </>
          )}
          <PrimaryButton label={`Crear ${ROLE_LABELS[selectedRole]}`} onPress={handleCreate} loading={loading} />
        </View>

        <Text style={[Typography.headlineMedium, styles.sectionTitle, { color: colors.text }]}>
          Entidades registradas
        </Text>

        {users.map((user) => {
          const Icon = ROLE_ICONS[user.userType as ManagedUserType] ?? UserIcon;
          return (
            <View key={user.id} style={[styles.userCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {user.avatar ? (
                <Image source={{ uri: user.avatar }} style={styles.userAvatar} contentFit="cover" />
              ) : (
                <View style={[styles.userIcon, { backgroundColor: `${colors.primary}18` }]}>
                  <Icon size={20} color={colors.primary} />
                </View>
              )}
              <View style={styles.userInfo}>
                <Text style={[Typography.titleMedium, { color: colors.text }]}>{user.name}</Text>
                <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>
                  {getRoleLabel(user.userType)} · {user.email}
                </Text>
                {user.badge ? (
                  <Text style={[Typography.labelMedium, { color: colors.textMuted }]}>{user.badge} · {user.department}</Text>
                ) : null}
              </View>
              <Pressable onPress={() => toggleActive(user)} style={styles.toggle}>
                <ToggleLeft size={22} color={user.active === false ? colors.textMuted : colors.primary} />
                <Text style={[Typography.labelMedium, { color: user.active === false ? colors.emergency : colors.primary }]}>
                  {user.active === false ? 'Inactivo' : 'Activo'}
                </Text>
              </Pressable>
            </View>
          );
        })}

        <Pressable
          style={[styles.linkRow, { backgroundColor: colors.card }, shadows.sm]}
          onPress={() => router.push('/(tabs)' as Href)}
        >
          <Text style={[Typography.bodyLarge, { color: colors.text, flex: 1 }]}>Ir a la app ciudadana</Text>
          <ChevronRight size={18} color={colors.textMuted} />
        </Pressable>

        <Pressable
          style={[styles.linkRow, { backgroundColor: colors.card }, shadows.sm]}
          onPress={() => router.push(MODULE_ROUTES.marketplace as Href)}
        >
          <Store size={20} color={colors.primary} />
          <Text style={[Typography.bodyLarge, { color: colors.text, flex: 1, marginLeft: Spacing.md }]}>Ver comercios</Text>
          <ChevronRight size={18} color={colors.textMuted} />
        </Pressable>

        <View style={{ height: 48 }} />
      </ModuleScreen>
    </RoleGuard>
  );
};

const styles = StyleSheet.create({
  statsRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.lg },
  statCard: {
    flex: 1,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
  },
  sectionTitle: { paddingHorizontal: Spacing.xl, marginTop: Spacing.lg, marginBottom: Spacing.md },
  roleRow: { paddingHorizontal: Spacing.xl, gap: Spacing.sm, paddingBottom: Spacing.md },
  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  form: {
    marginHorizontal: Spacing.xl,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
  },
  avatarRow: { alignItems: 'center', marginBottom: Spacing.sm },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  userIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  userInfo: { flex: 1, marginLeft: Spacing.md },
  toggle: { alignItems: 'center', gap: 4 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
});
