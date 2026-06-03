import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { Plus, ArrowUpRight, ArrowDownLeft } from 'lucide-react-native';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { SectionHeader } from '@/components/common/SectionHeader';
import { WalletCard } from '@/components/cards/WalletCard';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { WALLET_CARDS } from '@/data/mockData';
import { useWalletStore } from '@/store/walletStore';
import { formatCurrency } from '@/utils';
import { notificationSuccess } from '@/utils/haptics';

export const WalletScreen: React.FC = () => {
  const { colors, shadows } = useTheme();
  const balance = useWalletStore((s) => s.balance);
  const transactions = useWalletStore((s) => s.transactions);
  const hydrate = useWalletStore((s) => s.hydrate);
  const credit = useWalletStore((s) => s.credit);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const walletCards = WALLET_CARDS.map((card, i) =>
    i === 0 ? { ...card, value: formatCurrency(balance) } : card,
  );

  const handleRecharge = async () => {
    await credit(100000, 'Recarga wallet');
    Alert.alert('Recarga exitosa', 'Se acreditaron $100.000 a tu wallet CityLife.', [{ text: 'OK' }]);
    notificationSuccess();
  };

  const handleTransfer = () => {
    Alert.alert('Transferencia', 'Selecciona un contacto del Chocó para enviar dinero.', [{ text: 'OK' }]);
  };

  return (
    <ModuleScreen title="Wallet digital" subtitle="Tu dinero local en el Chocó">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cards}>
        {walletCards.map((card) => (
          <WalletCard key={card.id} card={card} />
        ))}
      </ScrollView>

      <View style={styles.actions}>
        <PrimaryButton label="Recargar" onPress={handleRecharge} style={styles.actionBtn} />
        <PrimaryButton label="Transferir" onPress={handleTransfer} variant="outline" style={styles.actionBtn} />
      </View>

      <SectionHeader title="Movimientos recientes" />

      {transactions.map((tx) => (
        <Pressable key={tx.id} style={[styles.txItem, { backgroundColor: colors.card }, shadows.sm]}>
          <View style={[styles.txIcon, { backgroundColor: tx.type === 'credit' ? 'rgba(0,200,83,0.12)' : 'rgba(0,87,255,0.08)' }]}>
            {tx.type === 'credit' ? (
              <ArrowDownLeft size={18} color={colors.success} />
            ) : (
              <ArrowUpRight size={18} color={colors.primary} />
            )}
          </View>
          <View style={styles.txContent}>
            <Text style={[Typography.titleMedium, { color: colors.text }]}>{tx.title}</Text>
            <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>{tx.category}</Text>
          </View>
          <View style={styles.txRight}>
            <Text style={[Typography.labelLarge, { color: tx.type === 'credit' ? colors.success : colors.text }]}>
              {formatCurrency(tx.amount)}
            </Text>
            <Text style={[Typography.labelMedium, { color: colors.textMuted }]}>{tx.date}</Text>
          </View>
        </Pressable>
      ))}
      <View style={{ height: 48 }} />
    </ModuleScreen>
  );
};

const styles = StyleSheet.create({
  cards: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg },
  actions: { flexDirection: 'row', paddingHorizontal: Spacing.xl, gap: Spacing.md, marginBottom: Spacing.lg },
  actionBtn: { flex: 1 },
  txItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
  },
  txIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  txContent: { flex: 1 },
  txRight: { alignItems: 'flex-end' },
});
