import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { Slot } from '../data/recipes';
import type { Entry, Food, Meal } from '../lib/types';

export type Screens = {
  Tabs: undefined; Add: { meal: Meal; template?: boolean }; Food: { food: Food; meal: Meal; entryId?: string; amt?: number; template?: boolean };
  Photo: { meal: Meal; template?: boolean };
  Scan: { meal: Meal; template?: boolean }; NewFood: { meal: Meal; name?: string; template?: boolean };
  Template: { id?: string; meal: Meal; entries?: Entry[]; name?: string }; Nutrients: undefined;
  Goal: undefined; Diet: undefined; Tastes: undefined; Planner: undefined; Plan: { id: string }; Recipe: { planId: string; day: number; slot: Slot }; About: undefined; Paste: { code?: string } | undefined;
  Train: undefined; Routine: { id?: string }; Session: undefined; Past: { id: string }; Chat: { say?: string }; Setup: undefined;
};
export const useNav = () => useNavigation<NativeStackNavigationProp<Screens>>();
export const useParams = <K extends keyof Screens>() => useRoute<RouteProp<Screens, K>>().params as NonNullable<Screens[K]>;
