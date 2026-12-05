// The valve box's active alert (tap left running, water while away, valve closed), with its
// countdown and the "It's me" button. Shown on Home and on Alerts.

import { useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Icon } from '@/components/ui';
import { useApp } from '@/lib/store';
import { colors } from '@/theme';

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

export function RunningAlert() {
  const { hub, dismissAlert, setValve } = useApp();
  const [busy, setBusy] = useState<'keep' | 'close' | 'open' | null>(null);
  const [failed, setFailed] = useState(false);
  const alert = hub?.alert;
  if (!hub || !alert) return null;

  const away = /away/i.test(alert.title);
  const counting = alert.left >= 0;
  const run = async (kind: 'keep' | 'close' | 'open', fn: () => Promise<boolean>) => {
    setBusy(kind);
    setFailed(!(await fn()));
    setBusy(null);
  };

  return (
    <Card style={{ borderColor: away ? colors.purple : colors.redBorder }} gap={12}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: away ? colors.purpleBg : colors.redBg,
          }}
        >
          <Icon name={away ? 'shield' : 'timer'} size={20} color={away ? colors.purpleText : colors.redText} />
        </View>
        <View style={{ flex: 1, gap: 3 }} accessibilityLiveRegion="polite">
          <AppText variant="title">{alert.title}</AppText>
          <AppText variant="small" color={colors.inkBody}>
            {alert.body}
          </AppText>
          {counting ? (
            <AppText variant="smallStrong" color={colors.redText}>
              {`The valve closes in ${mmss(alert.left)} unless someone is using water.`}
            </AppText>
          ) : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {counting ? (
          <>
            <Button flex size="md" label="It’s me, keep on" loading={busy === 'keep'} onPress={() => run('keep', dismissAlert)} />
            <Button flex size="md" variant="danger" label="Close now" loading={busy === 'close'} onPress={() => run('close', () => setValve('close'))} />
          </>
        ) : (
          <>
            {hub.valve === 'closed' ? (
              <Button flex size="md" label="Open water" loading={busy === 'open'} onPress={() => run('open', () => setValve('open'))} />
            ) : null}
            <Button flex size="md" variant="secondary" label="Dismiss" loading={busy === 'keep'} onPress={() => run('keep', dismissAlert)} />
          </>
        )}
      </View>
      {failed ? (
        <AppText variant="caption" color={colors.redText}>
          That didn’t reach the valve box. Try again.
        </AppText>
      ) : null}
    </Card>
  );
}
