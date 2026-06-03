import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { CheckCircle, Clock, FileText } from 'lucide-react-native';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { GOVERNMENT_SERVICES } from '@/data/modulesData';
import { notificationSuccess } from '@/utils/haptics';

const statusConfig = {
  available: { label: 'Disponible', color: '#00C853', icon: CheckCircle },
  pending: { label: 'En proceso', color: '#FFB300', icon: Clock },
  closed: { label: 'No disponible', color: '#FF3D00', icon: FileText },
};

export const GobiernoScreen: React.FC = () => {
  const { colors, shadows } = useTheme();
  const [requested, setRequested] = useState<string | null>(null);

  return (
    <ModuleScreen title="Gobierno Digital" subtitle="Trámites y servicios municipales offline">
      {GOVERNMENT_SERVICES.map((service) => {
        const config = statusConfig[service.status];
        const Icon = config.icon;
        const isRequested = requested === service.id;

        return (
          <View key={service.id} style={[styles.card, { backgroundColor: colors.card }, shadows.sm]}>
            <View style={styles.header}>
              <View style={[styles.iconWrap, { backgroundColor: `${config.color}18` }]}>
                <Icon size={22} color={config.color} />
              </View>
              <View style={styles.info}>
                <Text style={[Typography.titleMedium, { color: colors.text }]}>{service.title}</Text>
                <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>{service.description}</Text>
                {service.eta && (
                  <Text style={[Typography.labelMedium, { color: colors.textMuted, marginTop: 4 }]}>
                    Tiempo estimado: {service.eta}
                  </Text>
                )}
              </View>
            </View>
            {service.status === 'available' && (
              <PrimaryButton
                label={isRequested ? 'Solicitud enviada' : 'Solicitar trámite'}
                onPress={() => {
                  setRequested(service.id);
                  notificationSuccess();
                }}
                variant={isRequested ? 'secondary' : 'primary'}
                disabled={isRequested}
                style={{ marginTop: Spacing.md }}
              />
            )}
          </View>
        );
      })}
    </ModuleScreen>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  header: { flexDirection: 'row' },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  info: { flex: 1 },
});
