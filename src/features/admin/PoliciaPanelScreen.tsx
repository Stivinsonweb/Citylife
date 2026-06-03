import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { router, Href } from 'expo-router';
import { Shield, Map, MessageCircle, Siren, ChevronRight } from 'lucide-react-native';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { useAuthStore } from '@/store';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { MODULE_ROUTES } from '@/constants/routes';
import { incidentReportService } from '@/services/incidentReportService';
import { IncidentReport } from '@/types';

const STATUS_LABELS: Record<IncidentReport['status'], string> = {
  enviado: 'Recibido',
  recibido: 'Recibido',
  en_camino: 'En camino',
  resuelto: 'Resuelto',
};

export const PoliciaPanelScreen: React.FC = () => {
  const { colors, shadows } = useTheme();
  const user = useAuthStore((s) => s.user);
  const [reports, setReports] = useState<IncidentReport[]>([]);

  const loadReports = async () => {
    if (!user) return;
    const items = await incidentReportService.getForRecipient(user.id);
    setReports(items);
  };

  useEffect(() => {
    void loadReports();
  }, [user?.id]);

  const pending = reports.filter((r) => r.status !== 'resuelto').length;

  const advanceStatus = async (report: IncidentReport) => {
    const next =
      report.status === 'enviado' || report.status === 'recibido'
        ? 'en_camino'
        : report.status === 'en_camino'
          ? 'resuelto'
          : 'resuelto';
    await incidentReportService.updateStatus(report.id, next);
    await loadReports();
  };

  return (
    <RoleGuard allowed={['policia', 'superadmin']}>
      <ModuleScreen
        title="Centro de seguridad"
        subtitle={user?.badge ? `${user.badge} · ${user.department ?? 'Policía'}` : 'Patrullaje y reportes'}
      >
        <View style={[styles.banner, { backgroundColor: `${colors.primary}18` }]}>
          <Shield size={28} color={colors.primary} />
          <View style={styles.bannerText}>
            <Text style={[Typography.titleMedium, { color: colors.text }]}>Reportes ciudadanos</Text>
            <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>
              {pending} pendientes de atención
            </Text>
          </View>
        </View>

        {reports.length === 0 ? (
          <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.lg }]}>
            No hay reportes dirigidos a tu cuenta todavía.
          </Text>
        ) : (
          reports.map((item) => (
            <View
              key={item.id}
              style={[styles.incident, { backgroundColor: colors.card, borderColor: colors.border }, shadows.sm]}
            >
              <Text style={[Typography.titleMedium, { color: colors.text }]}>
                {item.authorName} · {item.authorCity}
              </Text>
              <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginTop: 4 }]}>
                {incidentReportService.formatTimestamp(item.createdAt)}
              </Text>
              <Text style={[Typography.bodyMedium, { color: colors.text, marginTop: Spacing.sm }]}>
                {item.description}
              </Text>
              <View style={[styles.badge, { backgroundColor: `${colors.primary}20` }]}>
                <Text style={[Typography.labelMedium, { color: colors.primary }]}>
                  {STATUS_LABELS[item.status]}
                </Text>
              </View>
              {item.status !== 'resuelto' ? (
                <Pressable onPress={() => void advanceStatus(item)} style={styles.actionLink}>
                  <Text style={[Typography.labelLarge, { color: colors.primary }]}>
                    {item.status === 'en_camino' ? 'Marcar resuelto' : 'Marcar en camino'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ))
        )}

        <Text style={[Typography.headlineMedium, styles.section, { color: colors.text }]}>Herramientas</Text>

        <PanelLink icon={Map} label="Mapa de patrullaje" route={MODULE_ROUTES.mapTab} colors={colors} />
        <PanelLink icon={Siren} label="Módulo de seguridad" route={MODULE_ROUTES.seguridad} colors={colors} />
        <PanelLink icon={MessageCircle} label="Chat operativo" route={MODULE_ROUTES.chatTab} colors={colors} />
        <PanelLink icon={Shield} label="Boletines oficiales" route={MODULE_ROUTES.gobierno} colors={colors} />

        <Pressable style={styles.tabsLink} onPress={() => router.push('/(tabs)' as Href)}>
          <Text style={[Typography.labelLarge, { color: colors.primary }]}>Ver app ciudadana</Text>
        </Pressable>
        <View style={{ height: 48 }} />
      </ModuleScreen>
    </RoleGuard>
  );
};

const PanelLink: React.FC<{
  icon: typeof Shield;
  label: string;
  route: string;
  colors: ReturnType<typeof useTheme>['colors'];
}> = ({ icon: Icon, label, route, colors }) => (
  <Pressable
    onPress={() => router.push(route as Href)}
    style={[styles.link, { backgroundColor: colors.card, borderColor: colors.border }]}
  >
    <Icon size={20} color={colors.primary} />
    <Text style={[Typography.bodyLarge, { color: colors.text, flex: 1, marginLeft: Spacing.md }]}>{label}</Text>
    <ChevronRight size={18} color={colors.textMuted} />
  </Pressable>
);

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
    maxWidth: 560,
    alignSelf: 'center',
    width: '100%',
  },
  bannerText: { flex: 1 },
  incident: {
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    maxWidth: 560,
    alignSelf: 'center',
    width: '100%',
  },
  badge: {
    alignSelf: 'flex-start',
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  actionLink: { marginTop: Spacing.sm },
  section: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xl, marginBottom: Spacing.md },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    maxWidth: 560,
    alignSelf: 'center',
    width: '100%',
  },
  tabsLink: { alignItems: 'center', marginTop: Spacing.lg },
});
