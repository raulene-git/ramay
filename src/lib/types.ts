import type { Tag, StoreId } from '../data/products';
import type { Slot } from '../data/recipes';

/** Amounts per 100g, or per portion for restaurant items. null = the source has no reliable value. */
export interface Nutrients {
  kcal: number; protein: number | null; carbs: number | null; sugars: number | null; fat: number | null;
  sat: number | null; fibre: number | null; salt: number | null;
  calcium: number | null; iron: number | null; vitC: number | null; vitD: number | null;
}
export type FoodSource = 'uk-table' | 'restaurant' | 'own-brand' | 'online' | 'custom' | 'recipe' | 'photo' | 'dish' | 'us';
export interface Food {
  id: string; name: string; brand?: string; src: FoodSource;
  basis: 'g' | 'portion'; n: Nutrients; servings: [string, number][]; extra?: string; staple?: boolean;
  /** drinks are measured in ml */ unit?: 'ml'; /** food group in the UK table */ group?: string;
  /** labels recorded for a branded product */ labels?: string[]; /** restaurant items and dishes */ veg?: 'vegetarian' | 'vegan' | 'fish';
}
export interface Entry { id: string; food: Food; amt: number }
export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snacks';
export const MEALS: Meal[] = ['breakfast', 'lunch', 'dinner', 'snacks'];
export type DayLog = Record<Meal, Entry[]> & { /** old entries, in 250ml glasses */ water: number; /** water in millilitres */ ml?: number };
export interface Template { id: string; name: string; meal: Meal; entries: Entry[]; uses: number }

export type Sex = 'male' | 'female';
export type Goal = 'lose' | 'maintain' | 'tone' | 'bulk';
export type Activity = 'low' | 'light' | 'moderate' | 'high';
export type Pace = 'gentle' | 'steady';
export interface Body {
  sex: Sex; age: number; heightCm: number; weightKg: number; activity: Activity; goal: Goal; pace: Pace;
  /** set by hand; replaces the recommendation */ customKcal?: number;
  /** grams a day, set by hand */ customProtein?: number;
  /** the coach sets calories for lean muscle gain, and corrects them from weigh-ins. on is when it last changed */ coach?: { on: string; adjust: number; why?: string };
}
export type DietStyle = 'everything' | 'pescatarian' | 'vegetarian' | 'vegan';
export interface Diet { style: DietStyle; avoid: Tag[]; loved: string[]; never: string[] }

/** boost is extra protein bought for this person alone, in grams of a product a day */
export interface PlanPerson { id: string; name: string; kcal: number; protein: number; diet?: Diet; boost?: { id: string; g: number }[] }
export interface PlanMeal { day: number; slot: Slot; recipeId: string }
export interface Plan {
  id: string; createdAt: string; store: StoreId; budget: number; days: number; slots: Slot[]; maxMins: number;
  people: PlanPerson[]; diet: Diet; meals: PlanMeal[]; have: string[]; ticked: string[];
  /** why this shop was chosen, when the app chose it */ why?: string; pick?: StoreId;
}
