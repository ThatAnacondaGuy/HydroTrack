import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, View } from 'react-native';

import { AppText, Icon, type IconName } from '@/components/ui';
import { colors, fonts } from '@/theme';

const TAB_ICON: Record<string, IconName> = {
  index: 'home',
  insights: 'insights',
  taps: 'tap',
  rewards: 'trophy',
  me: 'user',
};

/** The bottom bar from the design: an icon in a pale pill for the current tab, and a label. */
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        backgroundColor: colors.card,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingTop: 8,
        paddingHorizontal: 8,
        paddingBottom: Math.max(insets.bottom, 12),
      }}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const { options } = descriptors[route.key];
        const label = typeof options.title === 'string' ? options.title : route.name;
        const onPress = () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };
        const ink = focused ? colors.ocean : colors.inkMuted;
        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            style={{ flex: 1, alignItems: 'center', gap: 4, minHeight: 48 }}
          >
            <View
              style={{
                width: 52,
                height: 30,
                borderRadius: 15,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: focused ? colors.tint : 'transparent',
              }}
            >
              <Icon name={TAB_ICON[route.name] ?? 'home'} size={22} color={ink} />
            </View>
            <AppText variant="tiny" color={ink} style={{ fontFamily: focused ? fonts.body600 : fonts.body500 }}>
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
