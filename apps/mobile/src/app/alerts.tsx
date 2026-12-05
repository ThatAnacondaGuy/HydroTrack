import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { RunningAlert } from '@/components/home/RunningAlert';
import { AppText, Button, Card, Icon, Notice, Screen, ScreenHeader, SectionTitle, type IconName } from '@/components/ui';
import type { AlertKind, AlertLogEntry } from '@/lib/app-types';
import { formatDayTime } from '@/lib/derive';
import { useApp } from '@/lib/store';
import { colors } from '@/theme';

const KIND: Record<AlertKind, { icon: IconName; bg: string; ink: string; border: string }> = {
  urgent: { icon: 'timer', bg: colors.redBg, ink: colors.redText, border: colors.redBorder },
  leak: { icon: 'moon', bg: colors.amberBg, ink: colors.amberText, border: colors.amberBorder },
  drip: { icon: 'tap', bg: colors.amberBg, ink: colors.amberText, border: colors.amberBorder },
  budget: { icon: 'gauge', bg: colors.amberBg, ink: colors.amberText, border: colors.amberBorder },
  quality: { icon: 'flask', bg: colors.amberBg, ink: colors.amberText, border: colors.amberBorder },
  supply: { icon: 'supply', bg: colors.tint, ink: colors.ocean, border: colors.border },
  info: { icon: 'info', bg: colors.tint, ink: colors.ocean, border: colors.border },
};

const lookFor = (e: AlertLogEntry) =>
  /away/i.test(e.title) ? { ...KIND.urgent, icon: 'shield' as IconName, bg: colors.purpleBg, ink: colors.purpleText } : KIND[e.kind];

function IconCircle({ entry, size = 36 }: { entry: AlertLogEntry; size?: number }) {
  const look = lookFor(entry);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: look.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={look.icon} size={size > 30 ? 20 : 16} color={look.ink} strokeWidth={size > 30 ? 1.8 : 2} />
    </View>
  );
}

export default function AlertsScreen() {
  const { hub, alertLog, resolveAlert } = useApp();

  // The valve box's live alert and night note are shown from hub itself, so skip their log copies.
  const mirrored = (e: AlertLogEntry) =>
    (hub?.alert && e.kind === 'urgent' && e.title === hub.alert.title) || (hub?.night && e.kind === 'leak');
  const fresh = alertLog.filter((e) => e.resolvedAt === null && !mirrored(e));
  const earlier = alertLog.filter((e) => e.resolvedAt !== null);
  const count = fresh.length + (hub?.alert ? 1 : 0) + (hub?.night ? 1 : 0);

  return (
    <Screen
      header={
        <ScreenHeader
          title="Alerts"
          right={
            <Pressable
              onPress={() => router.push('/me')}
              accessibilityRole="button"
              accessibilityLabel="Alert settings"
              style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.tint : 'transparent' })}
            >
              <Icon name="sliders" size={22} />
            </Pressable>
          }
        />
      }
    >
      <SectionTitle>{`New · ${count}`}</SectionTitle>

      {hub?.alert ? <RunningAlert /> : null}

      {hub?.night ? (
        <Card style={{ borderColor: colors.amberBorder }} gap={10}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.amberBg, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="moon" size={20} color={colors.amberText} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="title">Possible leak at night</AppText>
              <AppText variant="small" color={colors.inkBody}>
                {hub.night}
              </AppText>
              <AppText variant="small" color={colors.inkBody}>
                Check toilets and taps for a slow leak.
              </AppText>
            </View>
          </View>
        </Card>
      ) : null}

      {fresh.map((e) => (
        <Card key={e.id} style={{ borderColor: lookFor(e).border }} gap={12}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <IconCircle entry={e} />
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="title">{e.title}</AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                {formatDayTime(e.at)}
              </AppText>
              <AppText variant="small" color={colors.inkBody} style={{ marginTop: 2 }}>
                {e.body}
              </AppText>
            </View>
          </View>
          {e.kind === 'drip' ? (
            <Button size="md" variant="secondary" label="I’ve turned it off" onPress={() => resolveAlert(e.id)} />
          ) : (
            <Button size="sm" variant="ghost" label="Dismiss" onPress={() => resolveAlert(e.id)} style={{ alignSelf: 'flex-start' }} />
          )}
        </Card>
      ))}

      {count === 0 ? (
        <Notice tone="success" icon="check" title="All clear">
          Nothing needs you right now.
        </Notice>
      ) : null}

      <SectionTitle>Earlier</SectionTitle>
      {earlier.length ? (
        <Card padding={0}>
          {earlier.map((e, i) => (
            <View
              key={e.id}
              style={{
                flexDirection: 'row',
                gap: 12,
                alignItems: 'flex-start',
                paddingHorizontal: 14,
                paddingVertical: 12,
                borderBottomWidth: i === earlier.length - 1 ? 0 : 1,
                borderBottomColor: colors.hairline,
              }}
            >
              <IconCircle entry={e} size={28} />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodyStrong">{e.title}</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  {`${formatDayTime(e.at)} · ${e.body}`}
                </AppText>
              </View>
            </View>
          ))}
        </Card>
      ) : (
        <AppText variant="small" color={colors.inkMuted}>
          Nothing yet. Alerts you’ve seen will stay here.
        </AppText>
      )}

      <Button variant="ghost" size="sm" label="Choose which alerts reach your phone" onPress={() => router.push('/me')} />
    </Screen>
  );
}
