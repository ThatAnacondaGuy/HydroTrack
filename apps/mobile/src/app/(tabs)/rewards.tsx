import { router } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { badges, liveDrops, weeklyChallenge } from '@/components/rewards/score';
import { AppText, Card, DemoBadge, Icon, ListRow, Screen } from '@/components/ui';
import { DEMO_LEADERBOARD, DEMO_REWARDS } from '@/lib/demo-data';
import { LEVELS, budgetState, dropsToday, fmt, lastSevenDays, levelFor, streakUnderBudget } from '@/lib/derive';
import { useApp } from '@/lib/store';
import { colors, fonts } from '@/theme';

function LevelTrack({ track, index }: { track: number; index: number }) {
  return (
    <View style={{ gap: 8 }} accessible accessibilityLabel={`Level path: ${LEVELS.map((l) => l.name).join(', ')}`}>
      <View style={{ height: 14 }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 4, height: 6, borderRadius: 3, backgroundColor: '#2A7AAE' }} />
        <View style={{ position: 'absolute', left: 0, top: 4, height: 6, width: `${track * 100}%`, borderRadius: 3, backgroundColor: colors.tankLine }} />
        {LEVELS.map((l, i) => (
          <View
            key={l.name}
            style={{
              position: 'absolute',
              top: 0,
              left: `${(i / (LEVELS.length - 1)) * 100}%`,
              marginLeft: i === 0 ? 0 : i === LEVELS.length - 1 ? -14 : -7,
              width: 14,
              height: 14,
              borderRadius: 7,
              borderWidth: 2,
              borderColor: i <= index ? '#FFFFFF' : colors.tankLine,
              backgroundColor: i <= index ? colors.tankLine : colors.ocean,
            }}
          />
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {LEVELS.map((l, i) => (
          <AppText key={l.name} variant={i === index ? 'tinyStrong' : 'tiny'} color={i === index ? '#FFFFFF' : colors.onBlue}>
            {l.name}
          </AppText>
        ))}
      </View>
    </View>
  );
}

export default function RewardsScreen() {
  const { hub, isDemo, history, settings, alertLog } = useApp();

  if (!hub) {
    return (
      <Screen inTabs>
        <AppText variant="h1">Rewards</AppText>
        <Card style={{ alignItems: 'center', paddingVertical: 40 }} gap={12}>
          <ActivityIndicator color={colors.ocean} />
          <AppText variant="body" color={colors.inkMuted}>
            Connecting to the valve box…
          </AppText>
        </Card>
      </Screen>
    );
  }

  const drops = isDemo ? DEMO_REWARDS.drops : liveDrops(history, hub);
  const lv = levelFor(drops);
  const streak = streakUnderBudget(hub.history, hub.budget);
  const week = lastSevenDays(hub);
  const ch = isDemo
    ? { under: DEMO_REWARDS.challenge.underLitres, target: DEMO_REWARDS.challenge.days, done: DEMO_REWARDS.challenge.done, complete: false, todayCanFinish: true }
    : weeklyChallenge(hub);
  const list = badges({ setupDone: settings.setupDone, streak, isDemo, alertLog, history, people: settings.household.people });
  const earned = list.filter((b) => b.earned).length;

  return (
    <Screen inTabs>
      <AppText variant="h1">Rewards</AppText>
      <DemoBadge />

      <Card tone="blue" gap={16} style={{ padding: 18 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ gap: 2 }}>
            <AppText color="#FFFFFF" style={{ fontFamily: fonts.display700, fontSize: 24, lineHeight: 30 }} accessibilityRole="header">
              {lv.level.name}
            </AppText>
            <AppText variant="small" color={colors.onBlue}>{`Level ${lv.index + 1} of ${LEVELS.length} · ${lv.level.meaning}`}</AppText>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <AppText color="#FFFFFF" style={{ fontFamily: fonts.mono600, fontSize: 24, lineHeight: 28 }}>
              {fmt(drops)}
            </AppText>
            <AppText variant="caption" color={colors.onBlue}>
              Drops
            </AppText>
          </View>
        </View>
        <LevelTrack track={lv.track} index={lv.index} />
        <AppText variant="small" color={colors.onBlue}>
          {lv.next ? `${fmt(lv.toNext)} more Drops to reach ${lv.next.name}, ${lv.next.meaning}` : 'Top level reached. Well done.'}
        </AppText>
      </Card>

      <Card gap={12}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="flame" size={20} color={colors.greenText} />
          <AppText variant="h2" style={{ flex: 1 }}>
            {streak ? `${streak}-day streak under budget` : 'No streak yet'}
          </AppText>
          <AppText variant="mono" color={colors.greenText} style={{ fontSize: 13 }}>{`+${dropsToday(streak)} today`}</AppText>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {week.map((d) => {
            const state = d.litres > 0 ? budgetState(d.litres, hub.budget) : null;
            const under = state !== null && d.litres < hub.budget;
            return (
              <View key={d.key} style={{ alignItems: 'center', gap: 4 }} accessible accessibilityLabel={`${d.isToday ? 'Today, in progress' : d.label}${d.isToday ? '' : under ? ', under budget' : state ? ', over budget' : ', no data'}`}>
                {d.isToday ? (
                  <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.sky, backgroundColor: colors.tintSoft }} />
                ) : (
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: under ? colors.green : state ? colors.redBg : '#F1F5F9',
                    }}
                  >
                    {under ? <Icon name="check" size={16} color="#FFFFFF" strokeWidth={2.5} /> : state ? <Icon name="close" size={14} color={colors.redText} strokeWidth={2.5} /> : null}
                  </View>
                )}
                <AppText variant={d.isToday ? 'tinyStrong' : 'tiny'} color={d.isToday ? colors.ocean : colors.inkMuted}>
                  {d.label}
                </AppText>
              </View>
            );
          })}
        </View>
        <AppText variant="caption" color={colors.inkMuted}>
          +10 Drops a day under budget, +10 more from day 5 of a streak
        </AppText>
      </Card>

      <Card gap={8}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
          <AppText variant="h2">This week’s challenge</AppText>
          <AppText variant="mono" color={colors.ocean} style={{ fontSize: 13 }}>
            +50 Drops
          </AppText>
        </View>
        <AppText variant="body" color={colors.inkBody}>{`Use under ${fmt(ch.under)} L on ${ch.target} of the last 7 days.`}</AppText>
        <View style={{ flexDirection: 'row', gap: 4, marginTop: 4 }} accessible accessibilityLabel={`${ch.done} of ${ch.target} days done`}>
          {Array.from({ length: ch.target }, (_, i) => (
            <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i < ch.done ? colors.sky : colors.border }} />
          ))}
        </View>
        <AppText variant="caption" color={colors.inkMuted}>
          {ch.complete ? 'Challenge done · +50 Drops' : `${ch.done} of ${ch.target} days done${ch.todayCanFinish ? ' · today can finish it' : ''}`}
        </AppText>
      </Card>

      <View style={{ gap: 10, marginTop: 4 }}>
        <AppText variant="h2">{`Badges · ${earned} of ${list.length}`}</AppText>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {list.map((b) => (
            <View key={b.id} style={{ width: 64, alignItems: 'center', gap: 6 }} accessible accessibilityLabel={`${b.name}, ${b.earned ? 'earned' : `locked: ${b.how}`}`}>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  borderWidth: 2,
                  borderStyle: b.earned ? 'solid' : 'dashed',
                  borderColor: b.earned ? colors.sky : '#94A3B8',
                  backgroundColor: b.earned ? colors.tint : '#F1F5F9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={b.icon} size={22} color={b.earned ? colors.ocean : colors.inkMuted} />
              </View>
              <AppText variant="tiny" align="center" color={b.earned ? colors.ink : colors.inkMuted}>
                {b.name}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      <Card padding={0}>
        <ListRow
          title="Society leaderboard"
          subtitle={isDemo ? `You’re ${DEMO_LEADERBOARD.rank}rd of ${DEMO_LEADERBOARD.homes} homes this month` : 'Opens when the HydroTrack service is live'}
          left={
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="podium" size={20} color={colors.ocean} />
            </View>
          }
          onPress={() => router.push('/leaderboard')}
          minHeight={60}
          last
        />
      </Card>
    </Screen>
  );
}
