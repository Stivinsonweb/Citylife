import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ChevronLeft, Mail, KeyRound, Lock } from 'lucide-react-native';
import { ScreenLayout } from '@/components/layouts/ScreenLayout';
import { FormInput } from '@/components/forms/FormInput';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useTheme } from '@/hooks';
import { Typography, Spacing, BorderRadius } from '@/theme';
import { recoveryService } from '@/services/recoveryService';
import { notificationSuccess } from '@/utils/haptics';

const emailSchema = z.object({
  email: z.string().email('Correo inválido'),
});

const resetSchema = z.object({
  email: z.string().email('Correo inválido'),
  code: z.string().min(6, 'Código de 6 dígitos'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
  confirmPassword: z.string().min(6, 'Confirma tu contraseña'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Las contraseñas no coinciden',
  path: ['confirmPassword'],
});

type EmailForm = z.infer<typeof emailSchema>;
type ResetForm = z.infer<typeof resetSchema>;

export default function RecoverScreen() {
  const { colors, shadows } = useTheme();
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [loading, setLoading] = useState(false);
  const [savedEmail, setSavedEmail] = useState('');
  const [demoCode, setDemoCode] = useState<string | null>(null);

  const emailForm = useForm<EmailForm>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '' },
  });

  const resetForm = useForm<ResetForm>({
    resolver: zodResolver(resetSchema),
    defaultValues: { email: '', code: '', password: '', confirmPassword: '' },
  });

  const sendCode = async (data: EmailForm) => {
    setLoading(true);
    const result = await recoveryService.requestCode(data.email);
    setLoading(false);

    if (!result.success) {
      Alert.alert('Recuperar cuenta', result.message);
      return;
    }

    setSavedEmail(data.email);
    setDemoCode(result.demoCode ?? null);
    resetForm.setValue('email', data.email);
    setStep('reset');
    notificationSuccess();
    Alert.alert('Código enviado', result.message);
  };

  const resetPassword = async (data: ResetForm) => {
    setLoading(true);
    const result = await recoveryService.resetPassword(data.email, data.code, data.password);
    setLoading(false);

    if (!result.success) {
      Alert.alert('Recuperar cuenta', result.message);
      return;
    }

    notificationSuccess();
    Alert.alert('Listo', result.message, [{ text: 'Iniciar sesión', onPress: () => router.replace('/(auth)/login') }]);
  };

  return (
    <ScreenLayout scrollable edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <ChevronLeft size={22} color={colors.text} />
          <Text style={[Typography.bodyLarge, { color: colors.text, marginLeft: 4 }]}>Volver</Text>
        </Pressable>

        <View style={[styles.hero, { backgroundColor: '#000000' }]}>
          <BrandLogo size="sm" showName showTagline={false} />
        </View>

        <View style={styles.content}>
          <Text style={[Typography.headlineLarge, { color: colors.text }]}>Recuperar cuenta</Text>
          <Text style={[Typography.bodyMedium, { color: colors.textSecondary, marginTop: Spacing.sm }]}>
            {step === 'email'
              ? 'Te enviaremos un código de verificación a tu correo.'
              : 'Ingresa el código recibido y define tu nueva contraseña.'}
          </Text>

          {step === 'email' ? (
            <>
              <Controller
                control={emailForm.control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <FormInput
                    label="Correo electrónico"
                    placeholder="tu@email.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={emailForm.formState.errors.email?.message}
                  />
                )}
              />
              <PrimaryButton label="Enviar código" onPress={emailForm.handleSubmit(sendCode)} loading={loading} />
            </>
          ) : (
            <>
              {demoCode && (
                <View style={[styles.demoBox, { backgroundColor: colors.card }, shadows.sm]}>
                  <Mail size={18} color={colors.primary} />
                  <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginLeft: Spacing.sm, flex: 1 }]}>
                    Demo offline: usa el código <Text style={{ color: colors.primary, fontFamily: 'Inter_700Bold' }}>{demoCode}</Text>
                  </Text>
                </View>
              )}

              <Controller
                control={resetForm.control}
                name="code"
                render={({ field: { onChange, onBlur, value } }) => (
                  <FormInput
                    label="Código de verificación"
                    placeholder="6 dígitos"
                    keyboardType="number-pad"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={resetForm.formState.errors.code?.message}
                  />
                )}
              />
              <Controller
                control={resetForm.control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <FormInput
                    label="Nueva contraseña"
                    placeholder="••••••••"
                    secureTextEntry
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={resetForm.formState.errors.password?.message}
                  />
                )}
              />
              <Controller
                control={resetForm.control}
                name="confirmPassword"
                render={({ field: { onChange, onBlur, value } }) => (
                  <FormInput
                    label="Confirmar contraseña"
                    placeholder="••••••••"
                    secureTextEntry
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={resetForm.formState.errors.confirmPassword?.message}
                  />
                )}
              />

              <PrimaryButton label="Restablecer contraseña" onPress={resetForm.handleSubmit(resetPassword)} loading={loading} />

              <Pressable
                onPress={() => emailForm.handleSubmit(sendCode)()}
                style={styles.resend}
              >
                <KeyRound size={16} color={colors.primary} />
                <Text style={[Typography.labelLarge, { color: colors.primary, marginLeft: 6 }]}>
                  Reenviar código a {savedEmail}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xl, paddingTop: Spacing.md },
  hero: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.md,
    borderRadius: BorderRadius.xl,
  },
  content: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl, paddingBottom: Spacing['3xl'] },
  demoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
  },
  resend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.lg,
  },
});
