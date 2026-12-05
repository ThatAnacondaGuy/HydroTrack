import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { BAR_COLOUR, BarChart, Legend, type Bar } from '@/components/insights/BarChart';
import { AppText, Card, ConnectionBanner, DemoBadge, Icon, Notice, Screen, Segmented } from '@/components/ui';
import { DEMO_DAY_BLOCKS, DEMO_MONTH_WEEKS, DEMO_SAVED_MONTH, DEMO_TAPS_WEEK, DEMO_WEEK_CHANGE_PCT } from '@/lib/demo-data';
import { billRupees, budgetState, dateKey, fmt, lastSevenDays, monthToDate, todayBlocks } from '@/lib/derive';
import { useApp } from '@/lib/store';
import { colors, fonts } from '@/theme';

type Period = 'day' | 'week' | 'month';
const PERIODS = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
] as const;

export default function InsightsScreen() {
  const { hub, isDemo, history, settings } = useApp();
  const [period, setPeriod] = useState<Period>('week');

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <AppText variant="h1">Insights</AppText>
      <View style={{ width: 210 }}>
        <Segmented accessibilityLabel="Period" options={PERIODS} value={period} onChange={setPeriod} />
      </View>
    </View>
  );

  if (!hub) {
    return (
      <Screen inTabs>
        {header}
        <ConnectionBanner />
        <Card style={{ alignItems: 'center', paddingVertical: 40 }} gap={12}>
          <ActivityIndicator color={colors.ocean} />
          <AppText variant="body" color={colors.inkMuted}>
            Connecting to the valve box…
          </AppText>
        </Card>
      </Screen>
    );
  }

  const budget = hub.budget;
  let label = '';
  let total = 0;
  let compare = '';
  let bars: Bar[] = [];
  let max = 1;
  let budgetLine: { litres: number; label: string } | undefined;
  let note: string | null = null;

  if (period === 'week') {
    const days = lastSevenDays(hub);
    bars = days.map((d) => ({ label: d.label, litres: d.litres, color: BAR_COLOUR[budgetState(d.litres, budget)], strong: d.isToday }));
    total = days.reduce((s, d) => s + d.litres, 0);
    const full = days.filter((d) => !d.isToday && d.litres > 0);
    const avg = full.length ? full.reduce((s, d) => s + d.litres, 0) / full.length : 0;
    label = 'Last 7 days';
    compare = isDemo
      ? `${-DEMO_WEEK_CHANGE_PCT}% less than last week · daily average ${fmt(avg)} L`
      : full.length
        ? `Daily average ${fmt(avg)} L over the full days`
        : 'The daily average shows after the first full day';
    max = Math.max(budget * 1.1, ...bars.map((b) => b.litres));
    budgetLine = { litres: budget, label: `Daily budget ${fmt(budget)} L` };
  } else if (period === 'day') {
    const blocks = isDemo ? DEMO_DAY_BLOCKS : todayBlocks(history);
    bars = blocks.map((l, i) => ({ label: String(i * 2), litres: l, color: colors.aqua }));
    total = hub.today;
    label = 'Today so far';
    compare = isDemo ? 'In 2-hour blocks · most of it between 6 and 10 am' : 'In 2-hour blocks';
    max = Math.max(10, ...blocks);
    if (!isDemo && history.todayLog.filter((p) => dateKey(new Date(p.t)) === dateKey(new Date())).length < 2) {
      note = 'The day view fills in while the app is open on your home Wi-Fi.';
    }
  } else {
    const weekly = budget * 7;
    let weeks: number[];
    if (isDemo) {
      weeks = DEMO_MONTH_WEEKS;
    } else {
      const now = new Date();
      weeks = [0, 0, 0, 0, 0];
      let any = false;
      for (let d = 1; d <= now.getDate(); d++) {
        const v = history.dayTotals[dateKey(new Date(now.getFullYear(), now.getMonth(), d))];
        if (v !== undefined) {
          weeks[Math.min(4, Math.floor((d - 1) / 7))] += v;
          any = true;
        }
      }
      weeks = weeks.slice(0, Math.min(5, Math.ceil(now.getDate() / 7)));
      if (!any) note = 'The month fills in day by day while the app is connected.';
    }
    bars = weeks.map((l, i) => ({ label: `Week ${i + 1}`, litres: l, color: BAR_COLOUR[budgetState(l, weekly)] }));
    total = weeks.reduce((s, l) => s + l, 0);
    label = 'This month so far';
    compare = isDemo ? `${fmt(DEMO_SAVED_MONTH.litres)} L less than your first month` : `Weekly budget ${fmt(weekly)} L`;
    max = Math.max(weekly * 1.1, ...weeks);
    budgetLine = { litres: weekly, label: `Weekly budget ${fmt(weekly)} L` };
  }

  const rate = settings.household.ratePerKl;
  const monthLitres = isDemo ? DEMO_MONTH_WEEKS.reduce((s, l) => s + l, 0) : monthToDate(history).litres;
  const tapName = (num: number | null, fallback?: string) =>
    num === null ? (fallback ?? 'Main pipe') : (settings.taps.find((t) => t.num === num)?.name ?? `Tap ${num}`);
  const topTaps = DEMO_TAPS_WEEK.slice(0, 4);
  const tapMax = Math.max(1, ...topTaps.map((t) => t.litres));

  return (
    <Screen inTabs>
      {header}
      <DemoBadge />
      <ConnectionBanner />

      <Card tone="blue" gap={4} accessible accessibilityLabel={`${label}: ${fmt(total)} litres. ${compare}`}>
        <AppText variant="small" color={colors.onBlue}>
          {label}
        </AppText>
        <AppText color="#FFFFFF" style={{ fontFamily: fonts.display800, fontSize: 34, lineHeight: 40 }}>
          {`${fmt(total)} L`}
        </AppText>
        <AppText variant="small" color={colors.onBlue}>
          {compare}
        </AppText>
      </Card>

      <Card style={{ paddingBottom: 12 }}>
        <BarChart bars={bars} max={max} budget={budgetLine} />
        {period !== 'day' ? <Legend /> : null}
      </Card>
      {note ? <Notice>{note}</Notice> : null}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Card style={{ flex: 1 }} gap={3}>
          <AppText variant="caption" color={colors.inkMuted}>
            Bill this month
          </AppText>
          {rate !== null ? (
            <>
              <AppText variant="monoLarge">{`₹${fmt(billRupees(monthLitres, rate))}`}</AppText>
              <AppText variant="tiny" color={colors.inkMuted}>
                {`₹${(rate / 1000).toFixed(2)} a litre`}
              </AppText>
            </>
          ) : (
            <Pressable onPress={() => router.push('/me')} accessibilityRole="button" accessibilityLabel="Add your water rate in Me" style={{ minHeight: 44, justifyContent: 'center' }}>
              <AppText variant="smallStrong" color={colors.ocean}>
                Add your water rate in Me
              </AppText>
            </Pressable>
          )}
        </Card>
        <Card tone={isDemo ? 'green' : 'default'} style={{ flex: 1 }} gap={3}>
          <AppText variant="caption" color={isDemo ? colors.greenInk : colors.inkMuted}>
            Saved this month
          </AppText>
          {isDemo ? (
            <>
              <AppText variant="monoLarge" color={colors.greenInk}>{`₹${fmt(billRupees(DEMO_SAVED_MONTH.litres, rate ?? 50))}`}</AppText>
              <AppText variant="tiny" color={colors.greenInk}>
                {`${fmt(DEMO_SAVED_MONTH.litres)} L saved`}
              </AppText>
            </>
          ) : (
            <AppText variant="small" color={colors.inkBody}>
              Shows after your first month
            </AppText>
          )}
        </Card>
      </View>

      <Card gap={10}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <AppText variant="h2">By tap, this week</AppText>
          <Pressable onPress={() => router.push('/taps')} accessibilityRole="button" accessibilityLabel="All taps" hitSlop={12} style={{ minHeight: 44, justifyContent: 'center', paddingLeft: 12 }}>
            <AppText variant="captionStrong" color={colors.ocean}>{`All ${settings.taps.length} taps`}</AppText>
          </Pressable>
        </View>
        {isDemo ? (
          topTaps.map((t) => (
            <View key={`${t.num ?? 'main'}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 26, height: 22, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: t.num === null ? colors.border : colors.tint }}>
                <AppText variant="monoSmall" color={t.num === null ? colors.inkMuted : colors.tintInk}>
                  {t.num === null ? '–' : String(t.num)}
                </AppText>
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <AppText variant="caption" numberOfLines={1}>
                  {tapName(t.num, t.name)}
                </AppText>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.track }}>
                  <View style={{ height: 6, borderRadius: 3, width: `${(t.litres / tapMax) * 100}%`, backgroundColor: t.num === null ? '#94A3B8' : colors.aqua }} />
                </View>
              </View>
              <AppText variant="monoSmall" style={{ width: 64, textAlign: 'right' }}>{`${fmt(t.litres)} L`}</AppText>
            </View>
          ))
        ) : (
          <AppText variant="small" color={colors.inkBody}>
            Use per tap needs a small transmitter in each tap light (a planned add-on). The totals above are measured at the main pipe.
          </AppText>
        )}
      </Card>

      {hub.night ? (
        <Notice tone="warning" icon="moon" title="Possible leak at night">
          {hub.night}
        </Notice>
      ) : (
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
          <Icon name="check" size={18} color={colors.greenText} />
          <AppText variant="small" color={colors.inkBody} style={{ flex: 1 }}>
            <AppText variant="smallStrong">Night leak check passed. </AppText>
            Water stopped for at least 10 minutes between 1 and 5 am.
          </AppText>
        </View>
      )}
    </Screen>
  );
}
