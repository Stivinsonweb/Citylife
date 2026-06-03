import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import { router, Href } from 'expo-router';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { useTheme, useChocoImages } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { MARKETPLACE_PRODUCTS } from '@/data/modulesData';
import { useCartStore } from '@/store/cartStore';
import { useWalletStore } from '@/store/walletStore';
import { formatCurrency } from '@/utils';
import { MODULE_ROUTES } from '@/constants/routes';
import { notificationSuccess } from '@/utils/haptics';
import { showAlert } from '@/utils/feedback';

export const CartScreen: React.FC = () => {
  const { colors, shadows } = useTheme();
  const { images: commerceImages } = useChocoImages('commerce');
  const lines = useCartStore((s) => s.lines);
  const hydrateCart = useCartStore((s) => s.hydrate);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeProduct = useCartStore((s) => s.removeProduct);
  const clear = useCartStore((s) => s.clear);
  const totalForProducts = useCartStore((s) => s.totalForProducts);
  const balance = useWalletStore((s) => s.balance);
  const hydrateWallet = useWalletStore((s) => s.hydrate);
  const debit = useWalletStore((s) => s.debit);

  useEffect(() => {
    hydrateCart();
    hydrateWallet();
  }, [hydrateCart, hydrateWallet]);

  const products = useMemo(
    () =>
      MARKETPLACE_PRODUCTS.map((p, i) => ({
        ...p,
        image: commerceImages[i]?.url ?? p.image,
      })),
    [commerceImages],
  );

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const cartLines = lines
    .map((line) => ({ line, product: productMap.get(line.productId) }))
    .filter((item): item is { line: typeof lines[0]; product: NonNullable<typeof item.product> } => Boolean(item.product));

  const total = totalForProducts(products);

  const checkout = () => {
    if (cartLines.length === 0) return;
    if (total > balance) {
      showAlert(
        'Saldo insuficiente',
        `Necesitas ${formatCurrency(total)} y tu wallet tiene ${formatCurrency(balance)}. Recarga en Wallet.`,
      );
      return;
    }
    const ok = debit(total, `Compra marketplace (${cartLines.length} productos)`);
    if (!ok) return;
    clear();
    notificationSuccess();
    showAlert('Compra exitosa', 'Tu pedido fue pagado con el saldo de tu wallet CityLife.');
  };

  return (
    <ModuleScreen title="Carrito" subtitle={`Saldo disponible: ${formatCurrency(balance)}`}>
      {cartLines.length === 0 ? (
        <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.xl }]}>
          Tu carrito está vacío. Agrega productos desde Marketplace Local.
        </Text>
      ) : (
        cartLines.map(({ line, product }) => (
          <View key={product.id} style={[styles.row, { backgroundColor: colors.card }, shadows.sm]}>
            <Image source={{ uri: product.image }} style={styles.image} contentFit="cover" />
            <View style={{ flex: 1 }}>
              <Text style={[Typography.titleMedium, { color: colors.text }]}>{product.name}</Text>
              <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>{product.seller}</Text>
              <Text style={[Typography.labelLarge, { color: colors.primary, marginTop: 4 }]}>{product.price}</Text>
              <View style={styles.qtyRow}>
                <Pressable onPress={() => setQuantity(product.id, line.quantity - 1)} style={styles.qtyBtn}>
                  <Minus size={16} color={colors.text} />
                </Pressable>
                <Text style={[Typography.labelLarge, { color: colors.text, marginHorizontal: Spacing.md }]}>{line.quantity}</Text>
                <Pressable onPress={() => setQuantity(product.id, line.quantity + 1)} style={styles.qtyBtn}>
                  <Plus size={16} color={colors.text} />
                </Pressable>
                <Pressable onPress={() => removeProduct(product.id)} style={{ marginLeft: 'auto' }}>
                  <Trash2 size={18} color={colors.emergency} />
                </Pressable>
              </View>
            </View>
          </View>
        ))
      )}

      {cartLines.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.totalRow}>
            <Text style={[Typography.titleMedium, { color: colors.text }]}>Total</Text>
            <Text style={[Typography.headlineMedium, { color: colors.text }]}>{formatCurrency(total)}</Text>
          </View>
          <PrimaryButton label="Pagar con wallet" onPress={checkout} />
          <PrimaryButton
            label="Ir a wallet"
            variant="outline"
            onPress={() => router.push(MODULE_ROUTES.wallet as Href)}
            style={{ marginTop: Spacing.sm }}
          />
        </View>
      )}
    </ModuleScreen>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    padding: Spacing.sm,
    gap: Spacing.sm,
  },
  image: { width: 88, height: 88, borderRadius: BorderRadius.md },
  qtyRow: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.sm },
  qtyBtn: { padding: Spacing.xs },
  footer: { paddingHorizontal: Spacing.xl, marginTop: Spacing.lg },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.md },
});
