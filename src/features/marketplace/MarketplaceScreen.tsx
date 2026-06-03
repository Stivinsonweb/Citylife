import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { Image } from 'expo-image';
import { ShoppingCart, MapPin, MessageCircle } from 'lucide-react-native';
import { router, Href } from 'expo-router';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { ChocoImageSlider } from '@/components/common/ChocoImageSlider';
import { SectionHeader } from '@/components/common/SectionHeader';
import { useTheme, useChocoImages, useRegion, useRequireAuth } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { MARKETPLACE_PRODUCTS } from '@/data/modulesData';
import { MODULE_ROUTES } from '@/constants/routes';
import { useCartStore } from '@/store/cartStore';
import { useWalletStore } from '@/store/walletStore';
import { useAuthStore } from '@/store';
import { isFoodProduct, sortByDistance } from '@/utils/geo';
import { navigateToMapWithRoutes, productToMarker } from '@/utils/mapNavigation';
import { openChatWithSeller } from '@/utils/merchantChat';
import { formatCurrency } from '@/utils';
import { notificationSuccess } from '@/utils/haptics';

export const MarketplaceScreen: React.FC = () => {
  const { colors, shadows } = useTheme();
  const { latitude, longitude } = useRegion();
  const { images: commerceImages } = useChocoImages('commerce');
  const user = useAuthStore((s) => s.user);
  const { requireAuth } = useRequireAuth();
  const addProduct = useCartStore((s) => s.addProduct);
  const removeProduct = useCartStore((s) => s.removeProduct);
  const lines = useCartStore((s) => s.lines);
  const count = useCartStore((s) => s.count);
  const hydrateCart = useCartStore((s) => s.hydrate);
  const balance = useWalletStore((s) => s.balance);
  const hydrateWallet = useWalletStore((s) => s.hydrate);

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

  const nearestFoods = useMemo(() => {
    const foods = products.filter((p) => isFoodProduct(p.category, p.name) && p.latitude && p.longitude);
    return sortByDistance(
      foods as Array<(typeof foods)[0] & { latitude: number; longitude: number }>,
      latitude,
      longitude,
    ).slice(0, 5);
  }, [products, latitude, longitude]);

  const toggleCart = (id: string) => {
    const inCart = lines.some((l) => l.productId === id);
    if (inCart) removeProduct(id);
    else addProduct(id);
    notificationSuccess();
  };

  const handleChatWithSeller = async (sellerName: string) => {
    if (!requireAuth('chatear con comercios')) return;
    if (!user) return;
    try {
      await openChatWithSeller(user, sellerName);
    } catch (e) {
      Alert.alert('Chat', e instanceof Error ? e.message : 'No se pudo abrir el chat.');
    }
  };

  return (
    <ModuleScreen title="Marketplace Local" subtitle={`Saldo wallet: ${formatCurrency(balance)}`}>
      <ChocoImageSlider title="Comercio y sabores del Chocó" category="commerce" height={190} />

      <SectionHeader title="Comidas más cercanas" />
      {nearestFoods.map((product) => (
        <Pressable
          key={`near-${product.id}`}
          onPress={() => navigateToMapWithRoutes(productToMarker(product))}
          style={({ pressed }) => [
            styles.foodCard,
            { backgroundColor: colors.card, opacity: pressed ? 0.92 : 1 },
            shadows.sm,
          ]}
        >
          <Image source={{ uri: product.image }} style={styles.foodImage} contentFit="cover" />
          <View style={{ flex: 1 }}>
            <Text style={[Typography.titleMedium, { color: colors.text }]}>{product.name}</Text>
            <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>{product.seller}</Text>
            <View style={styles.routeHint}>
              <MapPin size={14} color={colors.primary} />
              <Text style={[Typography.labelMedium, { color: colors.primary, marginLeft: 4 }]}>
                Ver rutas trazadas
              </Text>
            </View>
          </View>
          <Text style={[Typography.labelLarge, { color: colors.text }]}>{product.price}</Text>
        </Pressable>
      ))}

      <SectionHeader title="Todos los productos" />
      {products.map((product) => {
        const inCart = lines.some((l) => l.productId === product.id);
        return (
          <View key={product.id} style={[styles.card, { backgroundColor: colors.card }, shadows.sm]}>
            <Image source={{ uri: product.image }} style={styles.image} contentFit="cover" />
            <View style={styles.content}>
              <Text style={[Typography.labelMedium, { color: colors.primary }]}>{product.category}</Text>
              <Text style={[Typography.titleMedium, { color: colors.text }]}>{product.name}</Text>
              <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>{product.seller}</Text>
              <View style={styles.footer}>
                <Text style={[Typography.titleLarge, { color: colors.text }]}>{product.price}</Text>
                <View style={styles.actions}>
                  <Pressable
                    onPress={() => handleChatWithSeller(product.seller)}
                    style={[styles.chatBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    accessibilityLabel={`Chatear con ${product.seller}`}
                  >
                    <MessageCircle size={15} color={colors.primary} />
                  </Pressable>
                  <Pressable
                    onPress={() => toggleCart(product.id)}
                    style={[styles.cartBtn, { backgroundColor: inCart ? colors.success : colors.primary }]}
                  >
                    <ShoppingCart size={16} color="#FFF" />
                    <Text style={[Typography.labelMedium, { color: '#FFF', marginLeft: 6 }]}>
                      {inCart ? 'Agregado' : 'Agregar'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </View>
        );
      })}

      {count() > 0 && (
        <View style={{ paddingHorizontal: Spacing.xl, marginTop: Spacing.md }}>
          <PrimaryButton
            label={`Ver carrito (${count()})`}
            onPress={() => router.push(MODULE_ROUTES.carrito as Href)}
          />
        </View>
      )}
    </ModuleScreen>
  );
};

const styles = StyleSheet.create({
  foodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
  },
  foodImage: { width: 64, height: 64, borderRadius: BorderRadius.md },
  routeHint: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  card: {
    flexDirection: 'row',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  image: { width: 110, height: 130 },
  content: { flex: 1, padding: Spacing.md },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  chatBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
});
