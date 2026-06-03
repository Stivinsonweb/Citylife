import React, { useCallback, useEffect, useState } from 'react';

import { View, Text, StyleSheet, Pressable, Linking, Alert } from 'react-native';

import { Phone, Siren, Shield, Clock, ChevronDown } from 'lucide-react-native';

import { useLocalSearchParams } from 'expo-router';

import { ModuleScreen } from '@/components/layouts/ModuleScreen';

import { AlertCard } from '@/components/cards/AlertCard';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';

import { FormInput } from '@/components/forms/FormInput';

import { useTheme, useRequireAuth, useResponsiveLayout } from '@/hooks';

import { Typography, BorderRadius, Spacing } from '@/theme';

import { URBAN_ALERTS } from '@/data/mockData';

import { SECURITY_CONTACTS } from '@/data/modulesData';

import { notificationSuccess } from '@/utils/haptics';

import { useAuthStore } from '@/store';

import { incidentReportService } from '@/services/incidentReportService';

import { IncidentRecipientRole, IncidentReport } from '@/types';



const STATUS_LABELS: Record<IncidentReport['status'], string> = {

  enviado: 'Enviado',

  recibido: 'Recibido',

  en_camino: 'En camino',

  resuelto: 'Resuelto',

};



export const SeguridadScreen: React.FC = () => {

  const { colors, shadows } = useTheme();

  const { horizontalPadding } = useResponsiveLayout();

  const { requireAuth } = useRequireAuth();

  const user = useAuthStore((s) => s.user);

  const { emergency } = useLocalSearchParams<{ emergency?: string }>();

  const isEmergency = emergency === '1';

  const [report, setReport] = useState('');

  const [recipientRole, setRecipientRole] = useState<IncidentRecipientRole>('policia');

  const [pickerOpen, setPickerOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const [history, setHistory] = useState<IncidentReport[]>([]);



  const recipientOptions = incidentReportService.getRecipientOptions();

  const selectedRecipient = recipientOptions.find((o) => o.role === recipientRole);



  const loadHistory = useCallback(async () => {

    if (!user || user.userType === 'invitado') {

      setHistory([]);

      return;

    }

    const items = await incidentReportService.getByAuthor(user.id);

    setHistory(items);

  }, [user]);



  useEffect(() => {

    void loadHistory();

  }, [loadHistory]);



  const handleEmergency = () => {

    Alert.alert(

      'Emergencia activada',

      'Se notificará a las autoridades locales. ¿Deseas llamar al 123?',

      [

        { text: 'Cancelar', style: 'cancel' },

        { text: 'Llamar 123', onPress: () => Linking.openURL('tel:123') },

      ],

    );

    notificationSuccess();

  };



  const handleSubmitReport = async () => {

    if (!user || !requireAuth('enviar reportes')) return;

    if (report.trim().length < 10) return;



    setSubmitting(true);

    try {

      await incidentReportService.submitReport(user, recipientRole, report);

      setReport('');

      notificationSuccess();

      await loadHistory();

    } catch (error) {

      Alert.alert('Reporte', error instanceof Error ? error.message : 'No se pudo enviar el reporte.');

    } finally {

      setSubmitting(false);

    }

  };



  const sectionPad = { paddingHorizontal: horizontalPadding };



  return (

    <ModuleScreen

      title={isEmergency ? 'Emergencia' : 'Seguridad Ciudadana'}

      subtitle="Alertas, reportes y contactos de emergencia offline"

      headerColor={isEmergency ? 'rgba(255,61,0,0.12)' : undefined}

    >

      {isEmergency && (

        <Pressable onPress={handleEmergency} style={[styles.emergencyBtn, sectionPad, shadows.glow]}>

          <Siren size={28} color="#FFF" />

          <Text style={[Typography.titleLarge, { color: '#FFF', marginLeft: 12 }]}>Activar emergencia</Text>

        </Pressable>

      )}



      <View style={styles.section}>

        <Text style={[Typography.headlineMedium, { color: colors.text, marginBottom: Spacing.md }, sectionPad]}>

          Alertas urbanas

        </Text>

        {URBAN_ALERTS.map((alert) => (

          <AlertCard key={alert.id} alert={alert} />

        ))}

      </View>



      <View style={styles.section}>

        <Text style={[Typography.headlineMedium, { color: colors.text, marginBottom: Spacing.md }, sectionPad]}>

          Contactos de emergencia

        </Text>

        {SECURITY_CONTACTS.map((contact) => (

          <Pressable

            key={contact.id}

            onPress={() => Linking.openURL(`tel:${contact.phone.replace(/-/g, '')}`)}

            style={[styles.contactCard, sectionPad, { backgroundColor: colors.card }, shadows.sm]}

          >

            <View style={[styles.contactIcon, { backgroundColor: 'rgba(0,87,255,0.1)' }]}>

              <Shield size={20} color={colors.primary} />

            </View>

            <View style={styles.contactInfo}>

              <Text style={[Typography.titleMedium, { color: colors.text }]}>{contact.name}</Text>

              <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>{contact.phone}</Text>

            </View>

            <Phone size={18} color={colors.primary} />

          </Pressable>

        ))}

      </View>



      <View style={[styles.section, sectionPad]}>

        <Text style={[Typography.headlineMedium, { color: colors.text, marginBottom: Spacing.md }]}>

          Reportar incidente

        </Text>



        <Text style={[Typography.labelLarge, { color: colors.textSecondary, marginBottom: Spacing.sm }]}>

          Dirigido a

        </Text>

        <Pressable

          onPress={() => setPickerOpen((v) => !v)}

          style={[styles.recipientPicker, { borderColor: colors.border, backgroundColor: colors.card }]}

        >

          <Text style={[Typography.bodyLarge, { color: colors.text, flex: 1 }]}>

            {selectedRecipient?.label ?? 'Seleccionar destinatario'}

          </Text>

          <ChevronDown size={18} color={colors.textMuted} />

        </Pressable>

        {pickerOpen ? (

          <View style={[styles.recipientList, { borderColor: colors.border, backgroundColor: colors.card }]}>

            {recipientOptions.map((option) => (

              <Pressable

                key={option.id}

                onPress={() => {

                  setRecipientRole(option.role);

                  setPickerOpen(false);

                }}

                style={[

                  styles.recipientOption,

                  recipientRole === option.role && { backgroundColor: `${colors.primary}12` },

                ]}

              >

                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{option.label}</Text>

              </Pressable>

            ))}

          </View>

        ) : null}



        <FormInput

          label="Describe el incidente"

          placeholder="Ubicación, hora y detalles..."

          value={report}

          onChangeText={setReport}

          multiline

          numberOfLines={4}

          style={{ minHeight: 100, textAlignVertical: 'top', marginTop: Spacing.md }}

        />

        <PrimaryButton

          label={submitting ? 'Enviando…' : 'Enviar reporte'}

          onPress={handleSubmitReport}

          disabled={submitting || report.trim().length < 10}

        />

      </View>



      {history.length > 0 ? (

        <View style={[styles.section, sectionPad]}>

          <Text style={[Typography.headlineMedium, { color: colors.text, marginBottom: Spacing.md }]}>

            Mis reportes

          </Text>

          {history.map((item) => (

            <View

              key={item.id}

              style={[styles.historyCard, { backgroundColor: colors.card, borderColor: colors.border }, shadows.sm]}

            >

              <View style={styles.historyHeader}>

                <Clock size={16} color={colors.textMuted} />

                <Text style={[Typography.bodySmall, { color: colors.textMuted, marginLeft: 6, flex: 1 }]}>

                  {incidentReportService.formatTimestamp(item.createdAt)}

                </Text>

                <View style={[styles.statusBadge, { backgroundColor: `${colors.primary}18` }]}>

                  <Text style={[Typography.labelMedium, { color: colors.primary }]}>

                    {STATUS_LABELS[item.status]}

                  </Text>

                </View>

              </View>

              <Text style={[Typography.labelLarge, { color: colors.primary, marginTop: Spacing.sm }]}>

                Enviado a: {item.recipientLabel}

              </Text>

              <Text style={[Typography.bodyMedium, { color: colors.text, marginTop: Spacing.sm }]} numberOfLines={4}>

                {item.description}

              </Text>

            </View>

          ))}

        </View>

      ) : user && user.userType !== 'invitado' ? (

        <Text style={[Typography.bodySmall, { color: colors.textMuted, textAlign: 'center' }, sectionPad]}>

          Tus reportes enviados aparecerán aquí con su destinatario y estado.

        </Text>

      ) : null}



      <View style={{ height: 48 }} />

    </ModuleScreen>

  );

};



const styles = StyleSheet.create({

  emergencyBtn: {

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    backgroundColor: '#FF3D00',

    marginBottom: Spacing.xl,

    padding: Spacing.xl,

    borderRadius: BorderRadius.xl,

    maxWidth: 560,

    alignSelf: 'center',

    width: '100%',

  },

  section: { marginBottom: Spacing.xl },

  contactCard: {

    flexDirection: 'row',

    alignItems: 'center',

    padding: Spacing.lg,

    marginBottom: Spacing.sm,

    borderRadius: BorderRadius.lg,

    maxWidth: 560,

    alignSelf: 'center',

    width: '100%',

  },

  contactIcon: {

    width: 44,

    height: 44,

    borderRadius: BorderRadius.md,

    alignItems: 'center',

    justifyContent: 'center',

    marginRight: Spacing.md,

  },

  contactInfo: { flex: 1 },

  recipientPicker: {

    flexDirection: 'row',

    alignItems: 'center',

    borderWidth: 1,

    borderRadius: BorderRadius.lg,

    paddingHorizontal: Spacing.md,

    paddingVertical: Spacing.md,

  },

  recipientList: {

    borderWidth: 1,

    borderRadius: BorderRadius.lg,

    marginTop: Spacing.sm,

    overflow: 'hidden',

  },

  recipientOption: {

    paddingHorizontal: Spacing.md,

    paddingVertical: Spacing.md,

  },

  historyCard: {

    borderWidth: 1,

    borderRadius: BorderRadius.lg,

    padding: Spacing.lg,

    marginBottom: Spacing.sm,

  },

  historyHeader: {

    flexDirection: 'row',

    alignItems: 'center',

  },

  statusBadge: {

    paddingHorizontal: Spacing.sm,

    paddingVertical: 4,

    borderRadius: BorderRadius.full,

  },

});


