import React, { useEffect, useState } from 'react';

import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';

import { CreditCard, Smartphone, Plus, Check } from 'lucide-react-native';

import { ModuleScreen } from '@/components/layouts/ModuleScreen';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';

import { useTheme } from '@/hooks';

import { Typography, BorderRadius, Spacing } from '@/theme';

import { userSettingsService } from '@/services/userSettingsService';

import { notificationSuccess } from '@/utils/haptics';



const METHODS = [

  { id: '1', type: 'Nequi', number: '•••• 4567' },

  { id: '2', type: 'Daviplata', number: '•••• 8901' },

  { id: '3', type: 'Tarjeta débito', number: '•••• 2345' },

];



export const MetodosPagoScreen: React.FC = () => {

  const { colors, shadows } = useTheme();

  const [selected, setSelected] = useState('1');

  const [loading, setLoading] = useState(true);



  useEffect(() => {

    userSettingsService.getPayment().then((settings) => {

      setSelected(settings.defaultMethodId);

      setLoading(false);

    });

  }, []);



  const addMethod = () => {

    Alert.alert('Nuevo método', 'Próximamente podrás vincular más cuentas del Pacífico.', [{ text: 'OK' }]);

  };



  const setDefault = (id: string) => {

    setSelected(id);

  };



  const save = async () => {

    await userSettingsService.savePayment({ defaultMethodId: selected });

    notificationSuccess();

    Alert.alert('Método predeterminado', 'Se actualizó tu forma de pago principal.');

  };



  if (loading) return null;



  return (

    <ModuleScreen title="Métodos de pago" subtitle="Administra cómo pagas en CityLife">

      <View style={{ paddingHorizontal: Spacing.xl }}>

        {METHODS.map((method) => (

          <Pressable

            key={method.id}

            onPress={() => setDefault(method.id)}

            style={[styles.card, { backgroundColor: colors.card, borderColor: selected === method.id ? colors.primary : colors.border }, shadows.sm]}

          >

            <View style={[styles.icon, { backgroundColor: 'rgba(0,87,255,0.1)' }]}>

              {method.type.includes('Tarjeta') ? <CreditCard size={22} color={colors.primary} /> : <Smartphone size={22} color={colors.primary} />}

            </View>

            <View style={{ flex: 1 }}>

              <Text style={[Typography.titleMedium, { color: colors.text }]}>{method.type}</Text>

              <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>{method.number}</Text>

            </View>

            {selected === method.id && <Check size={20} color={colors.success} />}

          </Pressable>

        ))}



        <Pressable onPress={addMethod} style={[styles.addBtn, { borderColor: colors.border }]}>

          <Plus size={20} color={colors.primary} />

          <Text style={[Typography.labelLarge, { color: colors.primary, marginLeft: 8 }]}>Agregar método</Text>

        </Pressable>



        <PrimaryButton label="Guardar cambios" onPress={save} style={{ marginTop: Spacing.xl }} />

      </View>

    </ModuleScreen>

  );

};



const styles = StyleSheet.create({

  card: {

    flexDirection: 'row',

    alignItems: 'center',

    padding: Spacing.lg,

    borderRadius: BorderRadius.lg,

    borderWidth: 1.5,

    marginBottom: Spacing.sm,

  },

  icon: { width: 44, height: 44, borderRadius: BorderRadius.md, alignItems: 'center', justifyContent: 'center', marginRight: Spacing.md },

  addBtn: {

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    padding: Spacing.lg,

    borderRadius: BorderRadius.lg,

    borderWidth: 1.5,

    borderStyle: 'dashed',

    marginTop: Spacing.md,

  },

});

