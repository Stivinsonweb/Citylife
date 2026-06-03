import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Linking } from 'react-native';
import { ChevronDown, ChevronUp, Mail, Phone, MessageCircle } from 'lucide-react-native';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';

const FAQ = [
  { q: '¿Cómo funciona CityLife offline?', a: 'Todos tus datos se guardan en el dispositivo. Chat, wallet y tienda funcionan sin internet.' },
  { q: '¿Cómo registro mi comercio?', a: 'En Registro elige "Comerciante", completa tus datos y configura productos en Mi Tienda.' },
  { q: '¿Cómo contacto soporte?', a: 'Escríbenos a soporte@citylife.co o usa el chat con comercios verificados.' },
  { q: '¿Es seguro el wallet?', a: 'Tu wallet es local en esta versión MVP. Los pagos se simulan para demostración.' },
];

export const AyudaScreen: React.FC = () => {
  const { colors, shadows } = useTheme();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <ModuleScreen title="Centro de ayuda" subtitle="Preguntas frecuentes y soporte">
      <View style={{ paddingHorizontal: Spacing.xl }}>
        {FAQ.map((item, index) => {
          const open = openIndex === index;
          return (
            <Pressable
              key={item.q}
              onPress={() => setOpenIndex(open ? null : index)}
              style={[styles.faq, { backgroundColor: colors.card }, shadows.sm]}
            >
              <View style={styles.faqHeader}>
                <Text style={[Typography.titleMedium, { color: colors.text, flex: 1 }]}>{item.q}</Text>
                {open ? <ChevronUp size={18} color={colors.textMuted} /> : <ChevronDown size={18} color={colors.textMuted} />}
              </View>
              {open && (
                <Text style={[Typography.bodyMedium, { color: colors.textSecondary, marginTop: Spacing.sm }]}>
                  {item.a}
                </Text>
              )}
            </Pressable>
          );
        })}

        <View style={[styles.contact, { backgroundColor: colors.card }, shadows.sm]}>
          <Text style={[Typography.headlineMedium, { color: colors.text, marginBottom: Spacing.md }]}>Contacto</Text>
          <Pressable onPress={() => Linking.openURL('mailto:soporte@citylife.co')} style={styles.contactRow}>
            <Mail size={18} color={colors.primary} />
            <Text style={[Typography.bodyMedium, { color: colors.text, marginLeft: Spacing.sm }]}>soporte@citylife.co</Text>
          </Pressable>
          <Pressable onPress={() => Linking.openURL('tel:+573001234567')} style={styles.contactRow}>
            <Phone size={18} color={colors.primary} />
            <Text style={[Typography.bodyMedium, { color: colors.text, marginLeft: Spacing.sm }]}>+57 300 123 4567</Text>
          </Pressable>
          <Pressable style={styles.contactRow}>
            <MessageCircle size={18} color={colors.primary} />
            <Text style={[Typography.bodyMedium, { color: colors.text, marginLeft: Spacing.sm }]}>Chat de soporte (próximamente)</Text>
          </Pressable>
        </View>

        <PrimaryButton label="Reportar un problema" onPress={() => Linking.openURL('mailto:soporte@citylife.co?subject=Reporte%20CityLife')} variant="outline" style={{ marginTop: Spacing.xl, marginBottom: 48 }} />
      </View>
    </ModuleScreen>
  );
};

const styles = StyleSheet.create({
  faq: { padding: Spacing.lg, borderRadius: BorderRadius.lg, marginBottom: Spacing.sm },
  faqHeader: { flexDirection: 'row', alignItems: 'center' },
  contact: { padding: Spacing.lg, borderRadius: BorderRadius.lg, marginTop: Spacing.lg },
  contactRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.md },
});
