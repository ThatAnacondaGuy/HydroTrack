import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Icon, Notice, Screen, ScreenHeader, Segmented } from '@/components/ui';
import { DEMO_LEADERBOARD } from '@/lib/demo-data';
import { fmt, monthToDate } from '@/lib/derive';
import { useApp } from '@/lib/store';
import { colors, fonts } from '@/theme';

const SCOPES = [
  { value: 'society', label: 'Society' },
  { value: 'city', label: 'City' },
] as const;

export default function LeaderboardScreen() {
  const { isDemo, settings, history, hub } = useApp();
  const [scope, setScope] = useState<'society' | 'city'>('society');
  const nickname = settings.sharing.nickname || 'Your home';

  const month = monthToDate(history);
  const perPerson = month.days ? month.litres / month.days / Math.max(1, settings.household.people) : hub ? hub.today / Math.max(1, settings.household.people) : 0;

  return (
    <Screen header={<ScreenHeader title="Leaderboard" backLabel="Back to rewards" />}>
      <Segmented accessibilityLabel="Who to compare with" options={SCOPES} value={scope} onChange={setScope} />

      {scope === 'city' ? (
        <Card gap={12} style={{ padding: 18 }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="building" size={22} color={colors.ocean} />
          </View>
          <AppText variant="h1" style={{ fontSize: 20 }}>
            City leaderboard is planned
          </AppText>
          <AppText variant="body" color={colors.inkBody}>
            It opens when your city’s water department joins. Until then, nothing about your home leaves your society’s board.
          </AppText>
          {['Societies ranked by litres a person a day', 'Run with the city, using the same fair measure', 'Drops could turn into water-bill rebates'].map((t) => (
            <View key={t} style={{ flexDirection: 'row', gap: 8 }}>
              <AppText variant="body" color={colors.inkBody}>
                {'•'}
              </AppText>
              <AppText variant="body" color={colors.inkBody} style={{ flex: 1 }}>
                {t}
              </AppText>
            </View>
          ))}
          <Notice tone="success" icon="check">
            Your Drops already count, so nothing you save now is lost.
          </Notice>
        </Card>
      ) : !settings.sharing.leaderboard ? (
        <Card gap={12}>
          <AppText variant="h2">You’ve left the board</AppText>
          <AppText variant="body" color={colors.inkBody}>
            Your home is hidden from the society leaderboard. You can join again any time.
          </AppText>
          <Button variant="secondary" size="md" label="Change it in Me" onPress={() => router.push('/me')} />
        </Card>
      ) : isDemo ? (
        <>
          <Card tone="blue" gap={4}>
            <AppText color="#FFFFFF" style={{ fontFamily: fonts.display700, fontSize: 24, lineHeight: 30 }} accessibilityRole="header">
              {`${DEMO_LEADERBOARD.rank}rd of ${DEMO_LEADERBOARD.homes} homes`}
            </AppText>
            <AppText variant="small" color={colors.onBlue}>{`${DEMO_LEADERBOARD.society} · this month`}</AppText>
            <AppText variant="small" color={colors.onBlue} style={{ marginTop: 8 }}>
              {'Top 3 at month end earn '}
              <AppText variant="smallStrong" color="#FFFFFF" style={{ fontFamily: fonts.mono600 }}>
                +100 Drops
              </AppText>
            </AppText>
          </Card>
          <AppText variant="small" color={colors.inkBody}>
            Ranked by litres a person a day, so big and small families compete fairly. The city norm is 135 L.
          </AppText>
          <Card padding={0}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingTop: 10, paddingBottom: 6 }} importantForAccessibility="no-hide-descendants">
              <AppText variant="caption" color={colors.inkMuted}>
                Home
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                L a person a day
              </AppText>
            </View>
            {DEMO_LEADERBOARD.rows.map((r) => {
              const you = r.you === true;
              const top = r.rank <= 3;
              return (
                <View
                  key={r.rank}
                  accessible
                  accessibilityLabel={`Rank ${r.rank}, ${you ? `${nickname}, your home` : r.name}, ${r.perPerson} litres a person a day`}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    minHeight: 50,
                    paddingHorizontal: 14,
                    borderTopWidth: 1,
                    borderTopColor: you ? colors.tintBorder : colors.hairline,
                    borderBottomWidth: you ? 1 : 0,
                    borderBottomColor: colors.tintBorder,
                    backgroundColor: you ? colors.tintSoft : 'transparent',
                  }}
                >
                  <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: you ? colors.ocean : top ? colors.tint : 'transparent' }}>
                    <AppText variant="monoSmall" color={you ? '#FFFFFF' : top ? colors.ocean : colors.inkMuted} style={{ fontFamily: fonts.mono600, fontSize: 13 }}>
                      {String(r.rank)}
                    </AppText>
                  </View>
                  <AppText variant={you ? 'title' : 'body'} style={{ flex: 1, fontSize: 15 }}>
                    {you ? nickname : r.name}
                    {you ? (
                      <AppText variant="body" color={colors.inkMuted}>
                        {' (your home)'}
                      </AppText>
                    ) : null}
                  </AppText>
                  <AppText variant="mono" color={you ? colors.ocean : colors.ink}>
                    {String(r.perPerson)}
                  </AppText>
                </View>
              );
            })}
          </Card>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <Icon name="eye" size={16} color={colors.inkMuted} strokeWidth={2} />
            <AppText variant="small" color={colors.inkBody}>
              Others see only your nickname and litres a person.
            </AppText>
            <Button variant="ghost" size="sm" label="Leave the board in Me" onPress={() => router.push('/me')} />
          </View>
        </>
      ) : (
        <>
          <Notice title="Not live yet">
            The society leaderboard needs the HydroTrack service, which isn’t running yet. Your Drops count from today.
          </Notice>
          <Card gap={6}>
            <AppText variant="h2">Your number this month</AppText>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <AppText style={{ fontFamily: fonts.display800, fontSize: 40, lineHeight: 46 }}>{fmt(perPerson)}</AppText>
              <AppText variant="body" color={colors.inkMuted}>
                L a person a day
              </AppText>
            </View>
            <AppText variant="small" color={perPerson <= 135 ? colors.greenText : colors.amberText}>
              {perPerson <= 135 ? 'Under the city norm of 135 L.' : 'Over the city norm of 135 L.'}
            </AppText>
          </Card>
        </>
      )}
    </Screen>
  );
}
