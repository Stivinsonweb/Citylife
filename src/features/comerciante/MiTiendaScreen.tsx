import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { MapPin, Plus, Trash2 } from 'lucide-react-native';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { FormInput } from '@/components/forms/FormInput';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { useTheme } from '@/hooks';
import { useAuthStore } from '@/store';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { MerchantProduct } from '@/types';
import { notificationSuccess } from '@/utils/haptics';

export const MiTiendaScreen: React.FC = () => {
  const { colors, shadows } = useTheme();
  const user = useAuthStore((s) => s.user);
  const merchantStore = useAuthStore((s) => s.merchantStore);
  const saveMerchantStore = useAuthStore((s) => s.saveMerchantStore);

  const [storeName, setStoreName] = useState(merchantStore?.storeName ?? '');
  const [address, setAddress] = useState(merchantStore?.address ?? '');
  const [description, setDescription] = useState(merchantStore?.description ?? '');
  const [products, setProducts] = useState<MerchantProduct[]>(merchantStore?.products ?? []);
  const [newProduct, setNewProduct] = useState('');
  const [newPrice, setNewPrice] = useState('');

  const addProduct = () => {
    if (!newProduct.trim() || !newPrice.trim()) return;
    setProducts((prev) => [...prev, { id: Date.now().toString(), name: newProduct, price: newPrice }]);
    setNewProduct('');
    setNewPrice('');
  };

  const removeProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSave = async () => {
    await saveMerchantStore({
      storeName,
      description,
      address,
      latitude: 5.6944,
      longitude: -76.6581,
      products,
    });
    notificationSuccess();
  };

  if (user?.userType !== 'comerciante') {
    return (
      <ModuleScreen title="Mi Tienda" subtitle="Solo disponible para comerciantes">
        <Text style={[Typography.bodyMedium, { color: colors.textSecondary, padding: Spacing.xl }]}>
          Regístrate como comerciante para publicar tu tienda.
        </Text>
      </ModuleScreen>
    );
  }

  return (
    <ModuleScreen title="Mi Tienda" subtitle="Gestiona tu negocio en CityLife">
      <View style={{ paddingHorizontal: Spacing.xl }}>
        <FormInput label="Nombre de la tienda" value={storeName} onChangeText={setStoreName} placeholder="Sabor Pacífico" />
        <FormInput label="Descripción" value={description} onChangeText={setDescription} placeholder="Describe tu negocio" multiline />
        <FormInput label="Ubicación" value={address} onChangeText={setAddress} placeholder="Dirección en Quibdó" />

        <View style={[styles.locationCard, { backgroundColor: colors.card }, shadows.sm]}>
          <MapPin size={20} color={colors.primary} />
          <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginLeft: 8, flex: 1 }]}>
            Coordenadas: 5.6944, -76.6581 (Quibdó, Chocó)
          </Text>
        </View>

        <Text style={[Typography.headlineMedium, { color: colors.text, marginVertical: Spacing.lg }]}>
          Productos y precios
        </Text>

        {products.map((product) => (
          <View key={product.id} style={[styles.productRow, { backgroundColor: colors.card }, shadows.sm]}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.titleMedium, { color: colors.text }]}>{product.name}</Text>
              <Text style={[Typography.bodyMedium, { color: colors.primary }]}>{product.price}</Text>
            </View>
            <Pressable onPress={() => removeProduct(product.id)}>
              <Trash2 size={18} color={colors.emergency} />
            </Pressable>
          </View>
        ))}

        <View style={[styles.addBox, { borderColor: colors.border }]}>
          <FormInput label="Producto" value={newProduct} onChangeText={setNewProduct} placeholder="Sancocho de pescado" />
          <FormInput label="Precio" value={newPrice} onChangeText={setNewPrice} placeholder="$22.000" />
          <Pressable onPress={addProduct} style={[styles.addBtn, { backgroundColor: colors.surface }]}>
            <Plus size={18} color={colors.primary} />
            <Text style={[Typography.labelLarge, { color: colors.primary, marginLeft: 6 }]}>Añadir producto</Text>
          </Pressable>
        </View>

        <PrimaryButton label="Guardar tienda" onPress={handleSave} style={{ marginTop: Spacing.lg, marginBottom: 48 }} />
      </View>
    </ModuleScreen>
  );
};

const styles = StyleSheet.create({
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
  },
  addBox: { borderWidth: 1, borderRadius: BorderRadius.lg, padding: Spacing.lg, borderStyle: 'dashed' },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: Spacing.md, borderRadius: BorderRadius.md },
});
