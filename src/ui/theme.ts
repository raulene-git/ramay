/** All colours, fonts and spacing live here. Change a value once and the whole app follows. */
import { useColorScheme } from 'react-native';

export interface Theme {
  bg: string; card: string; ink: string; soft: string; line: string; field: string;
  /** main buttons and selected chips */ brand: string; onBrand: string; brandSoft: string;
  /** electric blue: the highlight that travels along the waves, links and progress */ accent: string;
  /** thin outline around the parts that matter */ edge: string;
  /** header gradient, top to bottom, and the leaf pattern on it */ heroA: string; heroB: string; leaf: string; track: string;
  label: string; onLabel: string; good: string; goodSoft: string; protein: string; carbs: string; fat: string;
}
const light: Theme = {
  bg: '#FCFDFB', card: '#F0F5EE', ink: '#17251C', soft: '#56675B', line: '#D9E4D6', field: '#FFFFFF',
  brand: '#2F5D43', onBrand: '#FFFFFF', brandSoft: '#DCE9D8', accent: '#1F4BFF', edge: '#17251C',
  heroA: '#F4F9F1', heroB: '#B4CFAD', leaf: '#6E9569', track: '#FFFFFF',
  label: '#FFFFFF', onLabel: '#17251C', good: '#2F5D43', goodSoft: '#DCE9D8', protein: '#1F4BFF', carbs: '#2F5D43', fat: '#C98A00',
};
const dark: Theme = {
  bg: '#0E1511', card: '#18231C', ink: '#EFF6EC', soft: '#A6B8A9', line: '#2B3B30', field: '#121C16',
  brand: '#A9C9A2', onBrand: '#0E1511', brandSoft: '#26382B', accent: '#7C9BFF', edge: '#8FAE8B',
  heroA: '#1A2A20', heroB: '#2F4A38', leaf: '#7FA57A', track: '#121C16',
  label: '#0E1511', onLabel: '#EFF6EC', good: '#A9C9A2', goodSoft: '#26382B', protein: '#7C9BFF', carbs: '#A9C9A2', fat: '#F0BE4A',
};
/** false = always white and sage. true = switch to the dark green version when the phone is in dark mode. */
const FOLLOW_DARK_MODE = false;
export const useTheme = (): Theme & { dark: boolean } => { const d = useColorScheme() === 'dark' && FOLLOW_DARK_MODE; return { ...(d ? dark : light), dark: d }; };
export const F = { display: 'Gabarito_700Bold', displayX: 'Gabarito_800ExtraBold', body: 'Figtree_400Regular', mid: 'Figtree_500Medium', bold: 'Figtree_700Bold' };
export const PAD = 18;
