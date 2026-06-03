import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { router, Href } from 'expo-router';
import { Flame, Map, Siren, Droplets, ChevronRight } from 'lucide-react-native';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { useAuthStore } from '@/store';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { MODULE_ROUTES } from '@/constants/routes';
import { incidentReportService } from '@/services/incidentReportService';
import { IncidentReport } from '@/types';

export const BomberoPanelScreen: React.FC = () => {
  const { colors, shadows } = useTheme();
  const user = useAuthStore((s) => s.user);
  const [reports, setReports] = useState<IncidentReport[]>([]);

  useEffect(() => {
    if (!user) return;
    void incidentReportService.getForRecipient(user.id).then(setReports);
  }, [user?.id]);

  const pending = reports.filter((r) => r.status !== 'resuelto').length;

  return (
    <RoleGuard allowed={['bombero', 'superadmin']}>
      <ModuleScreen
        title="Centro de emergencias"
        subtitle={user?.department ?? 'Despacho bomberos'}
      >
        <View style={[styles.alertBanner, shadows.glow]}>
          <Flame size={28} color="#FFF" />
          <View style={styles.bannerText}>
            <Text style={[Typography.titleMedium, { color: '#FFF' }]}>
              {pending} reportes activos
            </Text>
            <Text style={[Typography.bodySmall, { color: 'rgba(255,255,255,0.85)' }]}>
              Reportes ciudadanos dirigidos a bomberos
            </Text>
          </View>
        </View>

        {reports.length === 0 ? (
          <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.lg }]}>
            No hay reportes dirigidos a tu cuenta todavía.
          </Text>
        ) : (
          reports.map((item) => (
            <View key={item.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }, shadows.sm]}>
              <Text style={[Typography.titleMedium, { color: colors.text }]}>
                {item.authorName} · {item.authorCity}
              </Text>
              <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginTop: 4 }]}>
                {incidentReportService.formatTimestamp(item.createdAt)}
              </Text>
              <Text style={[Typography.bodyMedium, { color: colors.text, marginTop: Spacing.sm }]}>
                {item.description}
              </Text>
              <View style={[styles.priority, { backgroundColor: `${colors.emergency}15` }]}>
                <Text style={[Typography.labelMedium, { color: colors.emergency }]}>
                  {item.status.replace('_', ' ')}
                </Text>
              </View>
            </View>
          ))
        )}

        <Text style={[Typography.headlineMedium, styles.section, { color: colors.text }]}>Protocolos</Text>

        <PanelLink icon={Siren} label="Activar emergencia" route={MODULE_ROUTES.emergencia} colors={colors} />
        <PanelLink icon={Map} label="Mapa de riesgos" route={MODULE_ROUTES.mapTab} colors={colors} />
        <PanelLink icon={Droplets} label="Hidrantes y estaciones" route={MODULE_ROUTES.mapTab} colors={colors} />
        <PanelLink icon={Flame} label="Historial de incidentes" route={MODULE_ROUTES.seguridad} colors={colors} />

        <Pressable style={styles.tabsLink} onPress={() => router.push('/(tabs)' as Href)}>
          <Text style={[Typography.labelLarge, { color: colors.primary }]}>Ver app ciudadana</Text>
        </Pressable>
        <View style={{ height: 48 }} />
      </ModuleScreen>
    </RoleGuard>
  );
};

const PanelLink: React.FC<{
  icon: typeof Flame;
  label: string;
  route: string;
  colors: ReturnType<typeof useTheme>['colors'];
}> = ({ icon: Icon, label, route, colors }) => (
  <Pressable
    onPress={() => router.push(route as Href)}
    style={[styles.link, { backgroundColor: colors.card, borderColor: colors.border }]}
  >
    <Icon size={20} color={colors.emergency} />
    <Text style={[Typography.bodyLarge, { color: colors.text, flex: 1, marginLeft: Spacing.md }]}>{label}</Text>
    <ChevronRight size={18} color={colors.textMuted} />
  </Pressable>
);

const styles = StyleSheet.create({
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    backgroundColor: '#FF3D00',
    gap: Spacing.md,
  },
  bannerText: { flex: 1 },
  card: {
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  priority: {
    alignSelf: 'flex-start',
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  section: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xl, marginBottom: Spacing.md },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  tabsLink: { alignItems: 'center', marginTop: Spacing.lg },
});
