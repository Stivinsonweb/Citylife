import React, { useEffect, useState } from 'react';

import { View, Text, StyleSheet, Switch, Alert } from 'react-native';

import { Globe, Bell, MapPin } from 'lucide-react-native';

import { ModuleScreen } from '@/components/layouts/ModuleScreen';

import { FormInput } from '@/components/forms/FormInput';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';

import { useTheme } from '@/hooks';

import { useAuthStore } from '@/store';

import { Typography, BorderRadius, Spacing } from '@/theme';

import { userSettingsService } from '@/services/userSettingsService';

import { notificationSuccess } from '@/utils/haptics';



export const ConfiguracionScreen: React.FC = () => {

  const { colors, shadows } = useTheme();

  const user = useAuthStore((s) => s.user);

  const updateProfile = useAuthStore((s) => s.updateProfile);

  const [phone, setPhone] = useState(user?.phone ?? '');

  const [city, setCity] = useState(user?.city ?? '');

  const [pushEnabled, setPushEnabled] = useState(true);

  const [offlineMode, setOfflineMode] = useState(true);

  const [loading, setLoading] = useState(true);



  useEffect(() => {

    userSettingsService.getApp().then((settings) => {

      setPushEnabled(settings.pushEnabled);

      setOfflineMode(settings.offlineMode);

      setLoading(false);

    });

  }, []);



  const save = async () => {

    await updateProfile({ phone, city });

    await userSettingsService.saveApp({ pushEnabled, offlineMode });

    notificationSuccess();

    Alert.alert('Configuración guardada', 'Tus preferencias se actualizaron en el dispositivo.');

  };



  if (loading) return null;



  return (

    <ModuleScreen title="Configuración" subtitle="Personaliza tu experiencia CityLife">

      <View style={{ paddingHorizontal: Spacing.xl }}>

        <FormInput label="Teléfono" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

        <FormInput label="Ciudad" value={city} onChangeText={setCity} />



        <View style={[styles.row, { backgroundColor: colors.card }, shadows.sm]}>

          <Bell size={20} color={colors.primary} />

          <Text style={[Typography.bodyLarge, { color: colors.text, flex: 1, marginLeft: Spacing.md }]}>Notificaciones push</Text>

          <Switch value={pushEnabled} onValueChange={setPushEnabled} trackColor={{ true: colors.primary, false: colors.border }} thumbColor="#FFF" />

        </View>



        <View style={[styles.row, { backgroundColor: colors.card }, shadows.sm]}>

          <Globe size={20} color={colors.primary} />

          <Text style={[Typography.bodyLarge, { color: colors.text, flex: 1, marginLeft: Spacing.md }]}>Modo offline-first</Text>

          <Switch value={offlineMode} onValueChange={setOfflineMode} trackColor={{ true: colors.primary, false: colors.border }} thumbColor="#FFF" />

        </View>



        <View style={[styles.row, { backgroundColor: colors.card }, shadows.sm]}>

          <MapPin size={20} color={colors.primary} />

          <Text style={[Typography.bodySmall, { color: colors.textSecondary, flex: 1, marginLeft: Spacing.md }]}>

            Idioma: Español (Colombia)

          </Text>

        </View>



        <PrimaryButton label="Guardar configuración" onPress={save} style={{ marginTop: Spacing.xl }} />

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

});

