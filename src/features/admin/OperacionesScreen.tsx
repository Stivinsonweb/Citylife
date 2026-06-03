import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { router, Href } from 'expo-router';
import { Megaphone, FileWarning, Store, Map, ChevronRight } from 'lucide-react-native';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { MODULE_ROUTES } from '@/constants/routes';

const ACTIONS = [
  { icon: Megaphone, label: 'Publicar alerta urbana', subtitle: 'Avisos oficiales para ciudadanos', route: MODULE_ROUTES.gobierno },
  { icon: FileWarning, label: 'Reportes ciudadanos', subtitle: 'Cola de denuncias y solicitudes', route: MODULE_ROUTES.seguridad },
  { icon: Store, label: 'Moderar comercios', subtitle: 'Aprobar tiendas y marketplace', route: MODULE_ROUTES.marketplace },
  { icon: Map, label: 'Mapa operativo', subtitle: 'Incidentes y puntos de interés', route: MODULE_ROUTES.mapTab },
];

export const OperacionesScreen: React.FC = () => (
  <RoleGuard allowed={['superadmin', 'admin']}>
    <OperacionesContent />
  </RoleGuard>
);

const OperacionesContent: React.FC = () => {
  const { colors, shadows } = useTheme();

  return (
    <ModuleScreen title="Operaciones municipales" subtitle="Gestión diaria de la ciudad digital">
      <View style={[styles.summary, { backgroundColor: colors.card }, shadows.sm]}>
        <Text style={[Typography.titleLarge, { color: colors.text }]}>Resumen del día</Text>
        <View style={styles.metrics}>
          <Metric label="Alertas activas" value="3" colors={colors} />
          <Metric label="Reportes pendientes" value="12" colors={colors} />
          <Metric label="Comercios nuevos" value="5" colors={colors} />
        </View>
      </View>

      <Text style={[Typography.headlineMedium, styles.section, { color: colors.text }]}>Acciones rápidas</Text>

      {ACTIONS.map(({ icon: Icon, label, subtitle, route }) => (
        <Pressable
          key={label}
          onPress={() => router.push(route as Href)}
          style={[styles.action, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={[styles.iconWrap, { backgroundColor: `${colors.primary}15` }]}>
            <Icon size={22} color={colors.primary} />
          </View>
          <View style={styles.actionText}>
            <Text style={[Typography.titleMedium, { color: colors.text }]}>{label}</Text>
            <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>{subtitle}</Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} />
        </Pressable>
      ))}

      <Pressable style={styles.tabsLink} onPress={() => router.push('/(tabs)' as Href)}>
        <Text style={[Typography.labelLarge, { color: colors.primary }]}>Ver feed ciudadano</Text>
      </Pressable>
      <View style={{ height: 48 }} />
    </ModuleScreen>
  );
};

const Metric: React.FC<{ label: string; value: string; colors: ReturnType<typeof useTheme>['colors'] }> = ({
  label,
  value,
  colors,
}) => (
  <View style={styles.metric}>
    <Text style={[Typography.headlineMedium, { color: colors.primary }]}>{value}</Text>
    <Text style={[Typography.labelMedium, { color: colors.textMuted, textAlign: 'center' }]}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  summary: { marginHorizontal: Spacing.xl, padding: Spacing.lg, borderRadius: BorderRadius.lg },
  metrics: { flexDirection: 'row', marginTop: Spacing.lg, justifyContent: 'space-between' },
  metric: { flex: 1, alignItems: 'center' },
  section: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xl, marginBottom: Spacing.md },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: { flex: 1, marginLeft: Spacing.md },
  tabsLink: { alignItems: 'center', marginTop: Spacing.xl },
});
