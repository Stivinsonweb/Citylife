import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { ExploreSearchBar } from '@/components/explore/ExploreSearchBar';
import { userProfileService, PublicUserProfile } from '@/services/userProfileService';
import { getInitials } from '@/utils';
import { openUserProfile } from '@/utils/userNavigation';
import { User } from '@/types';

interface PeopleSearchModalProps {
  visible: boolean;
  onClose: () => void;
  currentUser: User;
}

export const PeopleSearchModal: React.FC<PeopleSearchModalProps> = ({ visible, onClose, currentUser }) => {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicUserProfile[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) {
      setQuery('');
      setResults([]);
      return;
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return;

    const trimmed = query.trim();
    if (trimmed.length < 1) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      const people = await userProfileService.searchPeople(trimmed, currentUser.id);
      setResults(people);
      setLoading(false);
    }, 220);

    return () => clearTimeout(timer);
  }, [query, visible, currentUser.id]);

  const handleSelect = useCallback(
    (profile: PublicUserProfile) => {
      onClose();
      openUserProfile(profile.id);
    },
    [onClose],
  );

  const renderItem = ({ item }: { item: PublicUserProfile }) => (
    <Pressable
      onPress={() => handleSelect(item)}
      style={({ pressed }) => [
        styles.resultRow,
        { borderBottomColor: colors.border },
        pressed && { backgroundColor: colors.surface },
      ]}
    >
      {item.avatar ? (
        <Image source={{ uri: item.avatar }} style={styles.avatar} contentFit="cover" />
      ) : (
        <View style={[styles.avatar, styles.initials, { backgroundColor: colors.primary }]}>
          <Text style={[Typography.labelLarge, { color: '#FFF' }]}>{getInitials(item.name)}</Text>
        </View>
      )}
      <View style={styles.resultText}>
        <Text style={[Typography.titleMedium, { color: colors.text }]} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={[Typography.bodySmall, { color: colors.textMuted }]} numberOfLines={1}>
          {item.city}
          {item.username ? ` · @${item.username}` : ''}
        </Text>
        {item.bio ? (
          <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginTop: 2 }]} numberOfLines={1}>
            {item.bio}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
          <Text style={[Typography.titleLarge, { color: colors.text }]}>Buscar personas</Text>
          <Pressable onPress={onClose} hitSlop={12}>
            <X size={24} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.searchWrap}>
          <ExploreSearchBar
            value={query}
            onChangeText={setQuery}
            placeholder="Nombre, usuario, ciudad o correo..."
          />
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: Spacing.xl }} />
        ) : query.trim().length === 0 ? (
          <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.xl }]}>
            Escribe para encontrar ciudadanos en CityLife
          </Text>
        ) : results.length === 0 ? (
          <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.xl }]}>
            No encontramos personas con «{query.trim()}»
          </Text>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing['3xl'],
    paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchWrap: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  listContent: {
    paddingBottom: Spacing['3xl'],
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  initials: { alignItems: 'center', justifyContent: 'center' },
  resultText: { flex: 1, marginLeft: Spacing.md },
});
