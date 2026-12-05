import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, space } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

export interface ScreenProps {
  children: ReactNode;
  /** Sits above the scrolling content, e.g. a ScreenHeader. */
  header?: ReactNode;
  /** Pinned to the bottom, e.g. the "Next" button in setup. */
  footer?: ReactNode;
  /** True for tab screens: the tab bar already handles the bottom edge. */
  inTabs?: boolean;
  background?: string;
  gap?: number;
  contentStyle?: StyleProp<ViewStyle>;
}

/** The frame of every screen: safe areas, background, 20 pt side margins and a scrolling column. */
export function Screen({ children, header, footer, inTabs, background = colors.bg, gap = space.gap, contentStyle }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const bottom = inTabs || footer ? 24 : insets.bottom + 24;
  return (
    <View style={{ flex: 1, backgroundColor: background, paddingTop: insets.top }}>
      {header}
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[{ paddingHorizontal: space.screen, paddingTop: header ? 4 : 16, paddingBottom: bottom, gap }, contentStyle]}
      >
        {children}
      </ScrollView>
      {footer ? (
        <View style={{ paddingHorizontal: space.screen, paddingTop: 12, paddingBottom: insets.bottom + 16, backgroundColor: background }}>
          {footer}
        </View>
      ) : null}
    </View>
  );
}

export interface ScreenHeaderProps {
  title: string;
  subtitle?: ReactNode;
  /** Where Back goes. By default it goes back, or home if there's nothing to go back to. */
  onBack?: () => void;
  backLabel?: string;
  /** No back button, e.g. on the first setup step. */
  noBack?: boolean;
  right?: ReactNode;
}

/** A pushed screen's top bar: back button, title and an optional action on the right. */
export function ScreenHeader({ title, subtitle, onBack, backLabel = 'Back', noBack, right }: ScreenHeaderProps) {
  const back = () => {
    if (onBack) onBack();
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingTop: 8, minHeight: 52 }}>
      {noBack ? (
        <View style={{ width: 10 }} />
      ) : (
        <Pressable
          onPress={back}
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          hitSlop={4}
          style={({ pressed }) => ({
            width: 44,
            height: 44,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pressed ? colors.tint : 'transparent',
          })}
        >
          <Icon name="back" size={22} strokeWidth={2} />
        </Pressable>
      )}
      <View style={{ flex: 1, gap: 1 }}>
        <AppText variant="h1">{title}</AppText>
        {typeof subtitle === 'string' ? (
          <AppText variant="caption" color={colors.inkMuted}>
            {subtitle}
          </AppText>
        ) : (
          subtitle
        )}
      </View>
      {right}
    </View>
  );
}

/** A small heading inside a screen, with more space above it than below. */
export function SectionTitle({ children, right }: { children: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
      <AppText variant="h2">{children}</AppText>
      {right}
    </View>
  );
}
