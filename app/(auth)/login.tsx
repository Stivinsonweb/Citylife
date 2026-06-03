import React, { useState } from 'react';

import { View, Text, StyleSheet, Pressable, KeyboardAvoidingView, Platform, Alert } from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';

import { Link, router } from 'expo-router';

import { useForm, Controller } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import { z } from 'zod';

import { Eye, EyeOff } from 'lucide-react-native';

import { ScreenLayout } from '@/components/layouts/ScreenLayout';

import { FormInput } from '@/components/forms/FormInput';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';

import { BrandLogo } from '@/components/common/BrandLogo';

import { useTheme } from '@/hooks';

import { useAuthStore } from '@/store';
import { checkSupabaseConnection } from '@/lib/supabase';
import { isSupabaseConfigured } from '@/config/env';

import { Typography, Spacing, BorderRadius } from '@/theme';



const loginSchema = z.object({

  identifier: z.string().min(3, 'Ingresa usuario o correo'),

  password: z.string().min(6, 'Mínimo 6 caracteres'),

});



type LoginForm = z.infer<typeof loginSchema>;



export default function LoginScreen() {

  const { colors, colorScheme } = useTheme();

  const login = useAuthStore((s) => s.login);

  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);

  const [loading, setLoading] = useState(false);

  const [guestLoading, setGuestLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);

  const [authError, setAuthError] = useState<string | null>(null);
  const [dbStatus, setDbStatus] = useState<string | null>(null);

  React.useEffect(() => {
    if (!isSupabaseConfigured()) {
      setDbStatus('Modo offline (AsyncStorage)');
      return;
    }
    checkSupabaseConnection().then((r) => setDbStatus(r.message));
  }, []);



  const isDark = colorScheme === 'dark';

  const heroGradient = isDark

    ? (['#020617', '#0f172a', colors.background] as const)

    : (['#dbeafe', '#f1f5f9', colors.background] as const);



  const { control, handleSubmit, formState: { errors } } = useForm<LoginForm>({

    resolver: zodResolver(loginSchema),

    defaultValues: { identifier: '', password: '' },

  });



  const onSubmit = async (data: LoginForm) => {

    setAuthError(null);

    setLoading(true);

    const ok = await login(data.identifier, data.password);

    setLoading(false);

    if (!ok) {

      const message = 'Usuario o contraseña incorrectos. Verifica tus datos e intenta de nuevo.';

      setAuthError(message);

      if (Platform.OS !== 'web') {

        Alert.alert('Acceso denegado', message);

      }

      return;

    }

    router.replace('/welcome');

  };



  const handleGuest = async () => {

    setGuestLoading(true);

    await continueAsGuest();

    setGuestLoading(false);

    router.replace('/(tabs)');

  };



  return (

    <ScreenLayout edges={['top', 'bottom']} style={{ backgroundColor: colors.background }}>

      <LinearGradient colors={heroGradient} style={styles.pageGradient}>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>

          <View style={styles.hero}>

            <BrandLogo size="md" showName showTagline={false} />

          </View>



          <View style={[styles.content, { backgroundColor: colors.background }]}>

            <Text style={[Typography.headlineLarge, { color: colors.text, textAlign: 'center' }]}>
              Iniciar sesión
            </Text>
            <Text
              style={[
                Typography.bodyMedium,
                { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs, marginBottom: Spacing.lg },
              ]}
            >
              Accede a tu cuenta de CityLife
            </Text>

            {dbStatus ? (
              <Text
                style={[
                  Typography.labelMedium,
                  {
                    color: dbStatus.startsWith('Conectado') ? colors.success ?? '#00C853' : colors.textMuted,
                    textAlign: 'center',
                    marginBottom: Spacing.sm,
                  },
                ]}
              >
                {dbStatus}
              </Text>
            ) : null}
            <Text style={[Typography.bodySmall, { color: colors.textMuted, textAlign: 'center', marginBottom: Spacing.md }]}>
              Demo: usuario City o city@citylife.co · clave 1234567890
            </Text>



            {authError ? (

              <View style={[styles.errorBox, { backgroundColor: isDark ? 'rgba(255,61,0,0.15)' : '#FEE2E2', borderColor: colors.emergency }]}>

                <Text style={[Typography.bodyMedium, { color: colors.emergency, textAlign: 'center' }]}>{authError}</Text>

              </View>

            ) : null}



            <View style={styles.form}>

              <Controller

                control={control}

                name="identifier"

                render={({ field: { onChange, onBlur, value } }) => (

                  <FormInput

                    label="Usuario o correo"

                    placeholder="City o tu@email.com"

                    autoCapitalize="none"

                    value={value}

                    onChangeText={(text) => {

                      setAuthError(null);

                      onChange(text);

                    }}

                    onBlur={onBlur}

                    error={errors.identifier?.message}

                  />

                )}

              />

              <Controller

                control={control}

                name="password"

                render={({ field: { onChange, onBlur, value } }) => (

                  <View>

                    <FormInput

                      label="Contraseña"

                      placeholder="••••••••"

                      secureTextEntry={!showPassword}

                      value={value}

                      onChangeText={(text) => {

                        setAuthError(null);

                        onChange(text);

                      }}

                      onBlur={onBlur}

                      error={errors.password?.message}

                    />

                    <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>

                      {showPassword ? <EyeOff size={20} color={colors.textMuted} /> : <Eye size={20} color={colors.textMuted} />}

                    </Pressable>

                  </View>

                )}

              />

            </View>



            <Link href="/(auth)/recover" asChild>

              <Pressable style={styles.forgot}>

                <Text style={[Typography.labelLarge, { color: colors.primary }]}>¿Olvidaste tu contraseña?</Text>

              </Pressable>

            </Link>



            <PrimaryButton label="Iniciar sesión" onPress={handleSubmit(onSubmit)} loading={loading} />



            <Pressable onPress={handleGuest} style={styles.guestBtn} disabled={guestLoading}>

              <Text style={[Typography.labelLarge, { color: colors.textSecondary }]}>

                {guestLoading ? 'Entrando...' : 'Continuar como invitado'}

              </Text>

              <Text style={[Typography.bodySmall, { color: colors.textMuted, textAlign: 'center', marginTop: 4 }]}>

                Explora sin cuenta · para interactuar debes iniciar sesión

              </Text>

            </Pressable>



            <View style={styles.register}>

              <Text style={[Typography.bodyMedium, { color: colors.textSecondary }]}>¿No tienes cuenta? </Text>

              <Link href="/(auth)/register" asChild>

                <Pressable>

                  <Text style={[Typography.labelLarge, { color: colors.primary }]}>Regístrate</Text>

                </Pressable>

              </Link>

            </View>

          </View>

        </KeyboardAvoidingView>

      </LinearGradient>

    </ScreenLayout>

  );

}



const styles = StyleSheet.create({

  flex: { flex: 1 },

  pageGradient: { flex: 1 },

  hero: {

    height: 260,

    alignItems: 'center',

    justifyContent: 'center',

    paddingTop: Spacing.lg,

  },

  content: {

    flex: 1,

    paddingHorizontal: Spacing.xl,

    paddingTop: Spacing.lg,

    borderTopLeftRadius: BorderRadius.xl,

    borderTopRightRadius: BorderRadius.xl,

  },

  errorBox: {

    borderWidth: 1,

    borderRadius: BorderRadius.lg,

    padding: Spacing.md,

    marginBottom: Spacing.md,

  },

  form: { marginTop: Spacing.sm, marginBottom: Spacing.md },

  eyeButton: { position: 'absolute', right: 16, top: 42 },

  forgot: { alignSelf: 'flex-end', marginBottom: Spacing.lg },

  guestBtn: { alignItems: 'center', marginTop: Spacing.lg, paddingVertical: Spacing.sm },

  register: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing.lg, paddingBottom: Spacing.xl },

});


