import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { useTheme } from '../../src/context/ThemeContext.js';
import { Icon } from '../../src/components/ui.js';

const tabs = [
  ['index', 'Overview', 'grid'],
  ['history', 'History', 'time'],
  ['analytics', 'Insights', 'pie-chart'],
  ['categories', 'Categories', 'pricetags'],
  ['settings', 'Settings', 'settings']
];

export default function TabsLayout() {
  const theme = useTheme();
  return <Tabs backBehavior="initialRoute" detachInactiveScreens={false} screenOptions={{
    headerShown: false,
    animation: 'none',
    sceneStyle: { backgroundColor: theme.bg },
    tabBarHideOnKeyboard: true,
    tabBarActiveTintColor: theme.accent,
    tabBarInactiveTintColor: theme.muted,
    tabBarLabelStyle: { fontSize: 10, fontWeight: '800', letterSpacing: 0.08 },
    tabBarItemStyle: { paddingTop: 4, paddingBottom: 2 },
    tabBarStyle: { backgroundColor: theme.tab, borderTopColor: theme.line, minHeight: 60 }
  }}>
    {tabs.map(([route, title, icon]) => <Tabs.Screen key={route} name={route} options={{
      title,
      tabBarIcon: ({ focused, color }) => <View style={{ width: 43, height: 29, borderRadius: 11,
        alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? theme.selection : 'transparent' }}>
        <Icon name={focused ? icon : icon + '-outline'} color={color} size={19} />
      </View>
    }} />)}
  </Tabs>;
}
