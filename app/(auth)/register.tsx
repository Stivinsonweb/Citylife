import React, { useState } from 'react';

import {

  View, Text, StyleSheet, Pressable, KeyboardAvoidingView, Platform, ScrollView, Alert,

} from 'react-native';

import { router } from 'expo-router';

import { useForm, Controller } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import { z } from 'zod';

import { ChevronLeft, UserRound, Store } from 'lucide-react-native';

import { ScreenLayout } from '@/components/layouts/ScreenLayout';

import { FormInput } from '@/components/forms/FormInput';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';

import { AvatarSelector } from '@/components/common/AvatarSelector';

import { useTheme } from '@/hooks';

import { useAuthStore } from '@/store';

import { Typography, BorderRadius, Spacing } from '@/theme';

import { DEFAULT_CITY } from '@/constants';

import { DEFAULT_AVATAR_URI } from '@/constants/avatars';

import { PublicUserType } from '@/types';



const registerSchema = z.object({

  name: z.string().min(2, 'Nombre requerido'),

  username: z

    .string()

    .min(3, 'Mínimo 3 caracteres')

    .max(20, 'Máximo 20 caracteres')

    .regex(/^[a-zA-Z0-9._-]+$/, 'Solo letras, números, punto, guion y guion bajo'),

  email: z.string().email('Correo inválido'),

  phone: z.string().min(10, 'Teléfono inválido'),

  city: z.string().min(2, 'Ciudad requerida'),

  password: z.string().min(6, 'Mínimo 6 caracteres'),

  confirmPassword: z.string(),

  storeName: z.string().optional(),

  storeAddress: z.string().optional(),

}).refine((data) => data.password === data.confirmPassword, {

  message: 'Las contraseñas no coinciden',

  path: ['confirmPassword'],

});



type RegisterForm = z.infer<typeof registerSchema>;



export default function RegisterScreen() {

  const { colors, shadows } = useTheme();

  const register = useAuthStore((s) => s.register);

  const [loading, setLoading] = useState(false);

  const [userType, setUserType] = useState<PublicUserType>('ciudadano');

  const [avatar, setAvatar] = useState(DEFAULT_AVATAR_URI);



  const { control, handleSubmit, formState: { errors }, watch } = useForm<RegisterForm>({

    resolver: zodResolver(registerSchema),

    defaultValues: {

      name: '',

      username: '',

      email: '',

      phone: '',

      city: DEFAULT_CITY,

      password: '',

      confirmPassword: '',

      storeName: '',

      storeAddress: '',

    },

  });



  const displayName = watch('name');



  const onSubmit = async (data: RegisterForm) => {

    if (userType === 'comerciante' && !data.storeName?.trim()) {

      Alert.alert('Datos incompletos', 'Ingresa el nombre de tu tienda.');

      return;

    }

    setLoading(true);

    try {

      await register({

        ...data,

        userType,

        avatar,

        username: data.username.trim().toLowerCase(),

      });

      router.replace('/welcome');

    } catch (e) {

      Alert.alert('Registro fallido', e instanceof Error ? e.message : 'No se pudo crear la cuenta.');

    } finally {

      setLoading(false);

    }

  };



  return (

    <ScreenLayout edges={['top', 'bottom']}>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>

        <View style={styles.header}>

          <Pressable onPress={() => router.back()} style={[styles.back, { backgroundColor: colors.card }]}>

            <ChevronLeft size={24} color={colors.text} />

          </Pressable>

          <Text style={[Typography.headlineLarge, { color: colors.text }]}>Crear cuenta</Text>

          <Text style={[Typography.bodyMedium, { color: colors.textSecondary, marginTop: 4 }]}>

            Elige cómo quieres usar CityLife

          </Text>

        </View>



        <View style={styles.typeRow}>

          <Pressable

            onPress={() => setUserType('ciudadano')}

            style={[

              styles.typeCard,

              { backgroundColor: colors.card, borderColor: userType === 'ciudadano' ? colors.primary : colors.border },

              userType === 'ciudadano' && shadows.glow,

            ]}

          >

            <UserRound size={28} color={userType === 'ciudadano' ? colors.primary : colors.textMuted} />

            <Text style={[Typography.titleMedium, { color: colors.text, marginTop: 8 }]}>Ciudadano</Text>

            <Text style={[Typography.bodySmall, { color: colors.textSecondary, textAlign: 'center', marginTop: 4 }]}>

              Publica, explora y conecta en tu ciudad

            </Text>

          </Pressable>

          <Pressable

            onPress={() => setUserType('comerciante')}

            style={[

              styles.typeCard,

              { backgroundColor: colors.card, borderColor: userType === 'comerciante' ? colors.primary : colors.border },

              userType === 'comerciante' && shadows.glow,

            ]}

          >

            <Store size={28} color={userType === 'comerciante' ? colors.primary : colors.textMuted} />

            <Text style={[Typography.titleMedium, { color: colors.text, marginTop: 8 }]}>Comerciante</Text>

            <Text style={[Typography.bodySmall, { color: colors.textSecondary, textAlign: 'center', marginTop: 4 }]}>

              Tienda local + publicaciones

            </Text>

          </Pressable>

        </View>



        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.form}>

          <AvatarSelector value={avatar} name={displayName || 'Usuario'} onChange={setAvatar} />



          <Controller control={control} name="name" render={({ field: { onChange, onBlur, value } }) => (

            <FormInput label="Nombre completo" placeholder="María Fernanda" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.name?.message} />

          )} />

          <Controller control={control} name="username" render={({ field: { onChange, onBlur, value } }) => (

            <FormInput

              label="Nombre de usuario"

              placeholder="maria.city"

              autoCapitalize="none"

              value={value}

              onChangeText={onChange}

              onBlur={onBlur}

              error={errors.username?.message}

            />

          )} />

          <Controller control={control} name="email" render={({ field: { onChange, onBlur, value } }) => (

            <FormInput label="Correo electrónico" placeholder="tu@email.com" keyboardType="email-address" autoCapitalize="none" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.email?.message} />

          )} />

          <Controller control={control} name="phone" render={({ field: { onChange, onBlur, value } }) => (

            <FormInput label="Teléfono" placeholder="+57 300 000 0000" keyboardType="phone-pad" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.phone?.message} />

          )} />

          <Controller control={control} name="city" render={({ field: { onChange, onBlur, value } }) => (

            <FormInput label="Ciudad" placeholder="Tu ciudad" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.city?.message} />

          )} />



          {userType === 'comerciante' && (

            <View style={[styles.merchantBox, { backgroundColor: 'rgba(0,87,255,0.08)', borderColor: colors.primary }]}>

              <Text style={[Typography.labelLarge, { color: colors.primary, marginBottom: Spacing.md }]}>

                Datos de tu tienda

              </Text>

              <Controller control={control} name="storeName" render={({ field: { onChange, onBlur, value } }) => (

                <FormInput label="Nombre de la tienda" placeholder="Sabor Pacífico" value={value} onChangeText={onChange} onBlur={onBlur} />

              )} />

              <Controller control={control} name="storeAddress" render={({ field: { onChange, onBlur, value } }) => (

                <FormInput label="Ubicación" placeholder="Dirección de tu negocio" value={value} onChangeText={onChange} onBlur={onBlur} />

              )} />

              <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginTop: -8, marginBottom: Spacing.sm }]}>

                Los productos y precios los configuras después en Mi Tienda.

              </Text>

            </View>

          )}



          <Controller control={control} name="password" render={({ field: { onChange, onBlur, value } }) => (

            <FormInput label="Contraseña" placeholder="••••••••" secureTextEntry value={value} onChangeText={onChange} onBlur={onBlur} error={errors.password?.message} />

          )} />

          <Controller control={control} name="confirmPassword" render={({ field: { onChange, onBlur, value } }) => (

            <FormInput label="Confirmar contraseña" placeholder="••••••••" secureTextEntry value={value} onChangeText={onChange} onBlur={onBlur} error={errors.confirmPassword?.message} />

          )} />

          <PrimaryButton

            label={userType === 'comerciante' ? 'Registrar tienda' : 'Registrarse'}

            onPress={handleSubmit(onSubmit)}

            loading={loading}

            style={{ marginTop: Spacing.md }}

          />

        </ScrollView>

      </KeyboardAvoidingView>

    </ScreenLayout>

  );

}



const styles = StyleSheet.create({

  flex: { flex: 1 },

  header: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md },

  back: { width: 40, height: 40, borderRadius: BorderRadius.md, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.lg },

  typeRow: { flexDirection: 'row', paddingHorizontal: Spacing.xl, gap: Spacing.md, marginBottom: Spacing.lg },

  typeCard: {

    flex: 1,

    alignItems: 'center',

    padding: Spacing.lg,

    borderRadius: BorderRadius.lg,

    borderWidth: 2,

  },

  form: { padding: Spacing.xl, paddingBottom: 48 },

  merchantBox: { padding: Spacing.lg, borderRadius: BorderRadius.lg, borderWidth: 1, marginBottom: Spacing.md },

});

