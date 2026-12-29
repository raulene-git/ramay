import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { Gabarito_700Bold } from '@expo-google-fonts/gabarito/700Bold';
import { Gabarito_800ExtraBold } from '@expo-google-fonts/gabarito/800ExtraBold';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { AppState, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AddScreen, FoodScreen, NewFoodScreen, ScanScreen, TemplateScreen } from './src/screens/add';
import { ChatScreen } from './src/screens/chat';
import { CoachScreen } from './src/screens/coach';
import { PasteScreen } from './src/screens/paste';
import { PhotoScreen } from './src/screens/photo';
import { ProgressScreen } from './src/screens/progress';
import { DietScreen, GoalScreen, Setup, TastesScreen } from './src/screens/setup';
import { PlanScreen, PlannerScreen, RecipeScreen, ShopScreen } from './src/screens/shop';
import { NutrientsScreen, TodayScreen } from './src/screens/today';
import { PastScreen, RoutineScreen, SessionScreen, TrainScreen } from './src/screens/train';
import { AboutScreen, YouScreen } from './src/screens/you';
import { DELIVERIES } from './src/data/delivered';
import { FIRST_PERSON } from './src/data/people';
import { deliver } from './src/lib/deliver';
import { flush, useApp } from './src/store/app';
import { Overlays, T } from './src/ui/kit';
import type { Screens } from './src/ui/nav';
import { useTheme } from './src/ui/theme';
import { WaveTabs } from './src/ui/wave';

const Stack = createNativeStackNavigator<Screens>(), Tab = createBottomTabNavigator();

function Tabs() {
  return <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={p => <WaveTabs {...p} />}>
    <Tab.Screen name="Diary" component={TodayScreen} /><Tab.Screen name="Coach" component={CoachScreen} /><Tab.Screen name="Progress" component={ProgressScreen} /><Tab.Screen name="You" component={YouScreen} /><Tab.Screen name="Food shop" component={ShopScreen} />
  </Tab.Navigator>;
}

/** Adds anything an update brought for the person whose profile is open. */
function useDeliveries() {
  const id = useApp(s => s.activeId), name = useApp(s => s.accounts.find(a => a.id === s.activeId)?.name ?? ''), hasBody = useApp(s => !!s.data?.body);
  useEffect(() => {
    const s = useApp.getState(), d = s.data; if (!d) return;
    for (const x of DELIVERIES) {
      const same = (n: string) => n.trim().toLowerCase().split(/\s+/)[0] === x.to.toLowerCase();
      const run = () => {
        const now = useApp.getState(), was = now.data!, next = deliver(was, x); if (!next) return;
        now.patch(next.training === was.training ? { got: next.got } : { got: next.got, training: next.training }); if (next.body && next.body !== was.body) now.setBody(next.body);
        if (next.training !== was.training || next.body !== was.body) now.say(next.training !== was.training ? 'Your new plan is in Coach' : 'Your coach set your targets', () => { const u = useApp.getState(); u.patch({ training: was.training }); if (was.body) u.setBody(was.body); });
      };
      if (same(name)) run();
      // A profile nobody has named yet could be anyone's, so ask once.
      else if (name === FIRST_PERSON && !s.accounts.some(a => same(a.name)) && !d.got?.includes(x.id + ':asked')) { s.patch({ got: [...(d.got ?? []), x.id + ':asked'] }); s.ask({ title: `Is this ${x.to}'s profile?`, body: `There's a new training plan for ${x.to}. Yes adds it and replaces the current routine. Logged workouts stay.`, yes: `Yes, I'm ${x.to}`, run: () => { useApp.getState().patchAccount({ name: x.to }); } }); }
    }
  }, [id, name, hasBody]);
}

function Main() {
  useDeliveries();
  const t = useTheme(), saveFailed = useApp(s => s.saveFailed);
  const base = t.dark ? DarkTheme : DefaultTheme;
  return <>
    {saveFailed && <View style={{ backgroundColor: t.label, padding: 12, paddingTop: 50 }}><T c={t.onLabel} w="mid">Your phone refused to save the last change. Free up some storage, then make the change again.</T></View>}
    <NavigationContainer theme={{ ...base, colors: { ...base.colors, background: t.bg, card: t.bg, text: t.ink, border: t.line, primary: t.accent } }} documentTitle={{ enabled: false }}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Tabs" component={Tabs} />
        <Stack.Screen name="Add" component={AddScreen} /><Stack.Screen name="Food" component={FoodScreen} /><Stack.Screen name="NewFood" component={NewFoodScreen} /><Stack.Screen name="Photo" component={PhotoScreen} /><Stack.Screen name="Scan" component={ScanScreen} /><Stack.Screen name="Template" component={TemplateScreen} />
        <Stack.Screen name="Nutrients" component={NutrientsScreen} /><Stack.Screen name="Goal" component={GoalScreen} /><Stack.Screen name="Diet" component={DietScreen} /><Stack.Screen name="Tastes" component={TastesScreen} />
        <Stack.Screen name="Paste" component={PasteScreen} /><Stack.Screen name="Train" component={TrainScreen} /><Stack.Screen name="Routine" component={RoutineScreen} /><Stack.Screen name="Session" component={SessionScreen} /><Stack.Screen name="Past" component={PastScreen} /><Stack.Screen name="Chat" component={ChatScreen} />
        <Stack.Screen name="Planner" component={PlannerScreen} /><Stack.Screen name="Plan" component={PlanScreen} /><Stack.Screen name="Recipe" component={RecipeScreen} /><Stack.Screen name="Setup" component={Setup} /><Stack.Screen name="About" component={AboutScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  </>;
}

export default function App() {
  const t = useTheme(), loaded = useApp(s => s.loaded), boot = useApp(s => s.boot);
  const [fonts, fontErr] = useFonts({ Figtree_400Regular, Figtree_500Medium, Figtree_700Bold, Gabarito_700Bold, Gabarito_800ExtraBold });
  useEffect(() => { void boot(); }, [boot]);
  useEffect(() => {
    const s = AppState.addEventListener('change', state => {
      if (state === 'background') void flush();
    });
    return () => s.remove();
  }, []);
  if (!loaded || (!fonts && !fontErr)) return <View style={{ flex: 1, backgroundColor: t.heroB }} />;
  return <SafeAreaProvider><StatusBar style={t.dark ? 'light' : 'dark'} /><View style={{ flex: 1, backgroundColor: t.bg }}><Main /><Overlays /></View></SafeAreaProvider>;
}
