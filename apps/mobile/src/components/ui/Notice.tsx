import type { ReactNode } from 'react';
import { View } from 'react-native';

import { formatTime } from '@/lib/derive';
import { useApp } from '@/lib/store';
import { colors } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export type NoticeTone = 'info' | 'success' | 'warning' | 'danger';

const TONE: Record<NoticeTone, { bg: string; ink: string; icon: string; name: IconName }> = {
  info: { bg: colors.tint, ink: colors.tintInk, icon: colors.ocean, name: 'info' },
  success: { bg: colors.greenBg, ink: colors.greenInk, icon: colors.greenText, name: 'check' },
  warning: { bg: colors.amberBg, ink: colors.amberInk, icon: colors.amberText, name: 'info' },
  danger: { bg: colors.redBg, ink: colors.redInk, icon: colors.redText, name: 'info' },
};

/** A tinted box with an icon and a short message. Text is never colour-only: the words carry it. */
export function Notice({ tone = 'info', icon, title, children }: { tone?: NoticeTone; icon?: IconName; title?: string; children?: ReactNode }) {
  const t = TONE[tone];
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 14, borderRadius: 16, backgroundColor: t.bg }}>
      <View style={{ marginTop: 1 }}>
        <Icon name={icon ?? t.name} size={18} color={t.icon} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        {title ? (
          <AppText variant="smallStrong" color={t.ink}>
            {title}
          </AppText>
        ) : null}
        {typeof children === 'string' ? (
          <AppText variant="small" color={t.ink}>
            {children}
          </AppText>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

/** "Demo mode · sample data" pill, shown on screens while the app runs on the pretend valve box. */
export function DemoBadge() {
  const { isDemo } = useApp();
  if (!isDemo) return null;
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, height: 24, borderRadius: 12, justifyContent: 'center', backgroundColor: colors.purpleBg }}>
      <AppText variant="tinyStrong" color={colors.purpleInk}>
        Demo mode · sample data
      </AppText>
    </View>
  );
}

/** Shown when the real valve box can't be reached: says so and when the last reading was. */
export function ConnectionBanner() {
  const { isDemo, status, lastUpdated, error } = useApp();
  if (isDemo || status !== 'offline') return null;
  const since = lastUpdated ? `Showing the reading from ${formatTime(lastUpdated)}.` : 'No reading yet.';
  return (
    <Notice tone="warning" icon="wifi" title="Can’t reach the valve box">
      {`${error ?? 'Check that your phone is on the home Wi-Fi.'} ${since}`}
    </Notice>
  );
}
