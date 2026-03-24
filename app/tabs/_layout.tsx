import { Tabs } from 'expo-router';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { COLORS, SHADOWS } from '../../lib/constants';

function TabIcon({ emoji, label, focused }: { emoji: string; label: string; focused: boolean }) {
  return (
    <View style={[styles.tabItem, focused && styles.tabItemFocused]}>
      <Text style={[styles.tabEmoji, focused && styles.tabEmojiFocused]}>{emoji}</Text>
      <Text style={[styles.tabLabel, focused && styles.tabLabelFocused]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
        tabBarHideOnKeyboard: true,
        // Allow each item to stretch full height so our custom TabIcon isn't clipped
        tabBarItemStyle: styles.tabBarItem,
        // Remove the fixed icon container size that was squishing the emoji
        tabBarIconStyle: styles.tabBarIcon,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" label="Home" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🔍" label="Explore" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="marketplace"
        options={{
          title: 'Shop',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🛍️" label="Shop" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Journey',
          tabBarIcon: ({ focused }) => <TabIcon emoji="⭐" label="Journey" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => <TabIcon emoji="👤" label="Profile" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const TAB_BAR_HEIGHT = Platform.OS === 'ios' ? 88 : 68;
const TAB_BAR_PADDING_BOTTOM = Platform.OS === 'ios' ? 24 : 8;

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    height: TAB_BAR_HEIGHT,
    paddingBottom: TAB_BAR_PADDING_BOTTOM,
    paddingTop: 0,
    ...SHADOWS.card,
  },
  // Each tab item fills the full bar height so nothing gets clipped
  tabBarItem: {
    height: TAB_BAR_HEIGHT,
    paddingTop: 0,
    paddingBottom: 0,
  },
  // Override the default fixed-size icon container — let our View control sizing
  tabBarIcon: {
    flex: 1,
    height: '100%',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 12,
    minWidth: 56,
  },
  tabItemFocused: {
    backgroundColor: COLORS.primaryLight,
  },
  tabEmoji: {
    fontSize: 20,
    opacity: 0.45,
    lineHeight: 24,
  },
  tabEmojiFocused: {
    opacity: 1,
  },
  tabLabel: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '500',
    lineHeight: 13,
  },
  tabLabelFocused: {
    color: COLORS.primary,
    fontWeight: '700',
  },
});