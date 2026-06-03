import React, { useEffect, useState } from 'react';

import { View, Text, StyleSheet, Switch, Pressable, Alert } from 'react-native';

import { Shield, Eye, MapPin, Bell } from 'lucide-react-native';

import { ModuleScreen } from '@/components/layouts/ModuleScreen';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';

import { useTheme } from '@/hooks';

import { Typography, BorderRadius, Spacing } from '@/theme';

import { userSettingsService } from '@/services/userSettingsService';

import { notificationSuccess } from '@/utils/haptics';



export const SeguridadPrivacidadScreen: React.FC = () => {

  const { colors, shadows } = useTheme();

  const [shareLocation, setShareLocation] = useState(true);

  const [biometric, setBiometric] = useState(false);

  const [urbanAlerts, setUrbanAlerts] = useState(true);

  const [profileVisible, setProfileVisible] = useState(true);

  const [loading, setLoading] = useState(true);



  useEffect(() => {

    userSettingsService.getSecurity().then((settings) => {

      setShareLocation(settings.shareLocation);

      setBiometric(settings.biometric);

      setUrbanAlerts(settings.urbanAlerts);

      setProfileVisible(settings.profileVisible);

      setLoading(false);

    });

  }, []);



  const save = async () => {

    await userSettingsService.saveSecurity({

      shareLocation,

      biometric,

      urbanAlerts,

      profileVisible,

    });

    notificationSuccess();

    Alert.alert('Preferencias guardadas', 'Tu configuración de seguridad se guardó localmente.');

  };



  const rows = [

    { icon: MapPin, label: 'Compartir ubicación en mapa', value: shareLocation, set: setShareLocation },

    { icon: Shield, label: 'Autenticación biométrica', value: biometric, set: setBiometric },

    { icon: Bell, label: 'Alertas urbanas push', value: urbanAlerts, set: setUrbanAlerts },

    { icon: Eye, label: 'Perfil visible para otros', value: profileVisible, set: setProfileVisible },

  ];



  if (loading) return null;



  return (

    <ModuleScreen title="Seguridad y privacidad" subtitle="Controla tu información en CityLife">

      <View style={{ paddingHorizontal: Spacing.xl }}>

        {rows.map(({ icon: Icon, label, value, set }) => (

          <View key={label} style={[styles.row, { backgroundColor: colors.card }, shadows.sm]}>

            <Icon size={20} color={colors.primary} />

            <Text style={[Typography.bodyLarge, { color: colors.text, flex: 1, marginLeft: Spacing.md }]}>{label}</Text>

            <Switch value={value} onValueChange={set} trackColor={{ true: colors.primary, false: colors.border }} thumbColor="#FFF" />

          </View>

        ))}

        <Pressable onPress={() => Alert.alert('Datos locales', 'Puedes exportar o borrar tus datos desde Configuración.')} style={styles.link}>

          <Text style={[Typography.labelLarge, { color: colors.primary }]}>Ver política de privacidad</Text>

        </Pressable>

        <PrimaryButton label="Guardar preferencias" onPress={save} style={{ marginTop: Spacing.xl }} />

      </View>

    </ModuleScreen>

  );

};



const styles = StyleSheet.create({

  row: {

    flexDirection: 'row',

    alignItems: 'center',

    padding: Spacing.lg,

    borderRadius: BorderRadius.lg,

    marginBottom: Spacing.sm,

  },

  link: { marginTop: Spacing.lg, alignItems: 'center' },

});

