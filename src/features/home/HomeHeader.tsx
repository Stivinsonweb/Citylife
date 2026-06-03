import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Bell, MapPin, Cloud, CloudRain, Sun, CloudLightning, Droplets, Clock, Search } from 'lucide-react-native';
import { PeopleSearchModal } from '@/components/home/PeopleSearchModal';
import { useTheme, useGreeting, useRegion } from '@/hooks';
import { useNotificationStore } from '@/store';
import { Typography, Spacing, BorderRadius } from '@/theme';
import { User } from '@/types';
import { weatherService, WeatherForecast } from '@/services/weatherService';
import { formatColombianClock } from '@/utils/colombianTime';

interface HomeHeaderProps {
  user: User;
  onNotifications?: () => void;
}

const WeatherIcon: React.FC<{ icon: WeatherForecast['icon']; color: string; size?: number }> = ({
  icon,
  color,
  size = 16,
}) => {
  if (icon === 'sun') return <Sun size={size} color={color} />;
  if (icon === 'rain') return <CloudRain size={size} color={color} />;
  if (icon === 'storm') return <CloudLightning size={size} color={color} />;
  return <Cloud size={size} color={color} />;
};

export const HomeHeader: React.FC<HomeHeaderProps> = ({ user, onNotifications }) => {
  const { colors } = useTheme();
  const greeting = useGreeting(user.name);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const { city, label, region, latitude, longitude } = useRegion();
  const [weather, setWeather] = useState<WeatherForecast | null>(null);
  const [clock, setClock] = useState(() => formatColombianClock());
  const [peopleSearchOpen, setPeopleSearchOpen] = useState(false);

  useEffect(() => {
    const load = () => {
      weatherService.getForecast(city || user.city, latitude, longitude).then(setWeather);
    };
    load();
    const weatherInterval = setInterval(load, 5 * 60 * 1000);
    return () => clearInterval(weatherInterval);
  }, [city, user.city, latitude, longitude]);

  useEffect(() => {
    const tick = setInterval(() => setClock(formatColombianClock()), 1000);
    return () => clearInterval(tick);
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <Text style={[Typography.headlineMedium, { color: colors.text }]}>{greeting}</Text>
        <View style={styles.metaRow}>
          <MapPin size={14} color={colors.primary} />
          <Text style={[Typography.bodyMedium, { color: colors.textSecondary, marginLeft: 4 }]}>
            {weather?.city ?? city ?? user.city}
          </Text>
          <Text style={[Typography.labelMedium, { color: colors.primary, marginLeft: 6 }]}>· {label}</Text>
        </View>

        {weather ? (
          <View style={[styles.weatherCard, { backgroundColor: colors.card }]}>
            <View style={styles.weatherTop}>
              <WeatherIcon icon={weather.icon} color={colors.secondary} size={18} />
              <Text style={[Typography.titleMedium, { color: colors.text, marginLeft: 6 }]}>
                {weather.temperature}°C
              </Text>
              <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginLeft: 8, flex: 1 }]}>
                {weather.description}
              </Text>
              <View style={styles.clockRow}>
                <Clock size={14} color={colors.textMuted} />
                <Text style={[Typography.labelLarge, { color: colors.text, marginLeft: 4 }]}>{clock}</Text>
              </View>
            </View>
            <View style={styles.rainRow}>
              <Droplets size={14} color={colors.primary} />
              <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginLeft: 6, flex: 1 }]}>
                Lluvia hoy {weather.rainTodayPct}% · Mañana {weather.rainTomorrowPct}%
              </Text>
            </View>
            <Text style={[Typography.labelMedium, { color: colors.primary, marginTop: 4 }]}>{weather.rainAlert}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={() => setPeopleSearchOpen(true)}
          style={[styles.iconBtn, { backgroundColor: colors.card }]}
          accessibilityRole="button"
          accessibilityLabel="Buscar personas"
        >
          <Search size={22} color={colors.text} strokeWidth={2} />
        </Pressable>
        <Pressable onPress={onNotifications} style={[styles.iconBtn, { backgroundColor: colors.card }]}>
          <Bell size={22} color={colors.text} strokeWidth={2} />
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
            </View>
          )}
        </Pressable>
      </View>

      <PeopleSearchModal
        visible={peopleSearchOpen}
        onClose={() => setPeopleSearchOpen(false)}
        currentUser={user}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  left: { flex: 1, marginRight: Spacing.md },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 6 },
  weatherCard: {
    marginTop: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
  },
  weatherTop: { flexDirection: 'row', alignItems: 'center' },
  clockRow: { flexDirection: 'row', alignItems: 'center' },
  rainRow: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.sm },
  actions: { flexDirection: 'row', gap: Spacing.sm },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FF3D00',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
  },
});
