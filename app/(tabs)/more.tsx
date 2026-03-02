import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import React, { useMemo } from 'react';
import {
  Dimensions,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useAppSelector } from '@/store/hooks';
import { getThemeColors } from '@/utils/theme';

type ThemeMode = 'dark' | 'light' | string;

const { width } = Dimensions.get('window');

function alpha(hex: string, opacity: number) {
  const o = Math.max(0, Math.min(1, opacity));
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${o})`;
}

export default function More() {
  const theme = useAppSelector((state) => state.settings.theme) as ThemeMode;
  const locale = useAppSelector((state) => state.settings.locale);
  const colors = getThemeColors(theme as any);
  const insets = useSafeAreaInsets();
  const isDark = theme === 'dark';

  const items = useMemo(
    () =>
      [
        {
          title: t('more.transactions'),
          subtitle: t('more.transactionsSubtitle'),
          icon: 'swap-horizontal',
          href: '/transactions',
          tone: 'primary',
        },
        {
          title: t('more.goals'),
          subtitle: t('more.goalsSubtitle'),
          icon: 'flag',
          href: '/goals',
          tone: 'success',
        },
        {
          title: t('more.recurring'),
          subtitle: t('more.recurringSubtitle'),
          icon: 'repeat',
          href: '/recurring',
          tone: 'purple',
        },
        {
          title: t('more.installments'),
          subtitle: t('more.installmentsSubtitle'),
          icon: 'layers',
          href: '/installments',
          tone: 'amber',
        },
        {
          title: t('more.investments'),
          subtitle: t('more.investmentsSubtitle'),
          icon: 'trending-up',
          href: '/investments',
          tone: 'mint',
        },
        {
          title: t('more.settings'),
          subtitle: t('more.settingsSubtitle'),
          icon: 'settings',
          href: '/settings',
          tone: 'neutral',
        },
      ] as const,
    [theme, locale]
  );

  const bg = colors.background;
  const card = colors.card;
  const border = colors.border;
  const text = colors.text;
  const muted = colors.muted;
  const primary = colors.primary;

  const heroBg = isDark ? '#0B1220' : '#0B1020';
  const heroText = '#FFFFFF';
  const menuLabel = locale === 'tr' ? 'Menüler' : t('more.subtitle');

  const toneMap = {
    primary: { chipBg: alpha('#2563EB', isDark ? 0.22 : 0.16), chipFg: '#2563EB' },
    success: { chipBg: alpha('#16A34A', isDark ? 0.22 : 0.16), chipFg: '#16A34A' },
    purple: { chipBg: alpha('#7C3AED', isDark ? 0.22 : 0.16), chipFg: '#7C3AED' },
    amber: { chipBg: alpha('#F59E0B', isDark ? 0.22 : 0.16), chipFg: '#F59E0B' },
    mint: { chipBg: alpha('#14B8A6', isDark ? 0.22 : 0.16), chipFg: '#14B8A6' },
    neutral: {
      chipBg: alpha('#94A3B8', isDark ? 0.22 : 0.14),
      chipFg: isDark ? '#CBD5E1' : '#475569',
    },
  } as const;

  const quick = [
    {
      title: t('more.transactions'),
      subtitle: t('more.transactionsSubtitle'),
      icon: 'swap-horizontal',
      href: '/transactions',
      tone: 'primary' as const,
    },
    {
      title: t('more.settings'),
      subtitle: t('more.settingsSubtitle'),
      icon: 'settings',
      href: '/settings',
      tone: 'success' as const,
    },
  ];

  const maxCardWidth = 540;
  const horizontalPadding = 18;
  const contentWidth = Math.min(width - horizontalPadding * 2, maxCardWidth);

  return (
    <ScrollView
      style={{ backgroundColor: bg }}
      contentContainerStyle={[
        styles.container,
        {
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 18,
        },
      ]}
      showsVerticalScrollIndicator={false}
      bounces>
      <View style={{ alignSelf: 'center', width: contentWidth, gap: 12 }}>
        {/* HERO */}
        <View style={[styles.hero, { backgroundColor: heroBg }]}>
          <View
            style={[
              styles.heroGlow,
              { backgroundColor: isDark ? '#2563EB' : '#3B82F6' },
            ]}
          />
          <View
            style={[
              styles.heroGlow2,
              { backgroundColor: isDark ? '#7C3AED' : '#22C55E' },
            ]}
          />

          <View style={styles.heroRow}>
            <View style={styles.heroIconWrap}>
              <Ionicons name="apps" size={18} color={heroText} />
            </View>
            <Text style={styles.heroKicker}>{menuLabel}</Text>
          </View>

          <Text style={styles.heroTitle}>{t('more.title')}</Text>
          <Text style={styles.heroText}>{t('more.transactionsSubtitle')}</Text>

          <View style={styles.heroStatsRow}>
            <View
              style={[
                styles.heroPill,
                { backgroundColor: alpha('#FFFFFF', isDark ? 0.1 : 0.14) },
              ]}>
              <Ionicons name="flash" size={14} color={heroText} />
              <Text style={styles.heroPillText}>{t('more.transactions')}</Text>
            </View>
            <View
              style={[
                styles.heroPill,
                { backgroundColor: alpha('#FFFFFF', isDark ? 0.1 : 0.14) },
              ]}>
              <Ionicons name="shield-checkmark" size={14} color={heroText} />
              <Text style={styles.heroPillText}>{t('more.settings')}</Text>
            </View>
          </View>
        </View>

  

        {/* LIST */}
        <View style={{ gap: 10 }}>
          {items.map((item) => {
            const tone = toneMap[item.tone];
            return (
              <Link key={item.href} href={item.href} asChild>
                <Pressable
                  style={({ pressed }) => [
                    styles.rowCard,
                    {
                      backgroundColor: card,
                      borderColor: border,
                      opacity: pressed ? 0.96 : 1,
                    },
                  ]}>
                  {/* SOL BLOK */}
                  <View style={styles.rowLeft}>
                    <View style={[styles.rowIconWrap, { backgroundColor: tone.chipBg }]}>
                      <Ionicons name={item.icon as any} size={20} color={tone.chipFg} />
                    </View>

                    <View style={styles.rowTextWrap}>
                      <Text style={[styles.rowTitle, { color: text }]} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={[styles.rowSubtitle, { color: muted }]} numberOfLines={2}>
                        {item.subtitle}
                      </Text>
                      
                    </View>
                    <View style={styles.rowRight}>
                    <Ionicons name="chevron-forward" size={18} color={muted} />
                  </View>
                  </View>

              
                  
                </Pressable>
              </Link>
            );
          })}
        </View>

        <View style={{ height: 8 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    gap: 12,
  },

  hero: {
    borderRadius: 24,
    padding: 18,
    overflow: 'hidden',
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.18,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 10 },
      },
      android: { elevation: 4 },
    }),
  },
  heroGlow: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    opacity: 0.32,
    top: -90,
    right: -90,
  },
  heroGlow2: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    opacity: 0.25,
    bottom: -70,
    left: -60,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroKicker: {
    fontSize: 12,
    color: '#C7D2FE',
    letterSpacing: 1.6,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  heroText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E2E8F0',
    maxWidth: 260,
    lineHeight: 18,
  },
  heroStatsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
    flexWrap: 'wrap',
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  heroPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  quickRow: {
    flexDirection: 'row',
    gap: 12,
  },
  quickCard: {
    flex: 1,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    gap: 8,
    minHeight: 108,
  },
  quickTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quickIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTitle: {
    fontSize: 15,
    fontWeight: '900',
  },
  quickSubtitle: {
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 17,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
  },
  sectionBadge: {
    minWidth: 34,
    height: 26,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionBadgeText: {
    fontSize: 12,
    fontWeight: '900',
  },


  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    // flex: 1, // sol blok alanı doldurur
    // minWidth: 0,
    // paddingHorizontal: 12,
    // marginHorizontal: 2,
    padding:6
  },
  rowIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '900',
  },
  rowSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  rowRight: {
    marginLeft: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0, 
  },
});
