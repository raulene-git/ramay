/** The wavy lines: header edge, dividers, progress and the bottom menu, with the blue highlight that runs along them. */
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import React, { useEffect, useId, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { CircleUserRound, Dumbbell, NotebookPen, ShoppingBasket, TrendingUp } from './icons';
import { T, tap } from './kit';
import { PAD, useTheme } from './theme';

/** A sine line from x0 to x1. */
export function wave(y: number, amp: number, len: number, x0: number, x1: number, move = true) {
  let d = '';
  for (let x = x0; ; x = Math.min(x + 3, x1)) { d += `${!d && move ? 'M' : 'L'}${x.toFixed(1)} ${(y + amp * Math.sin((x / len) * Math.PI * 2)).toFixed(2)}`; if (x >= x1) return d; }
}
let still = false;
void AccessibilityInfo.isReduceMotionEnabled().then(v => { still = v; }).catch(() => {});

/** Eases towards a new value. Jumps straight there when Reduce Motion is on. */
export function useGlide(to: number, ms = 480, from = to) {
  const [v, setV] = useState(still ? to : from), now = useRef(v); now.current = v;
  useEffect(() => {
    const a = now.current; if (a === to) return; if (still) { setV(to); return; }
    let id = 0; const t0 = Date.now(), step = () => { const p = Math.min(1, (Date.now() - t0) / ms); setV(a + (to - a) * (1 - (1 - p) ** 3)); if (p < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step); return () => cancelAnimationFrame(id);
  }, [to, ms]);
  return v;
}
function useWidth() { const [w, setW] = useState(0); return [w, (e: { nativeEvent: { layout: { width: number } } }) => setW(Math.round(e.nativeEvent.layout.width))] as const; }

export function Wiggle({ colour, thick = 1.5, width, style }: { colour?: string; thick?: number; width?: number; style?: StyleProp<ViewStyle> }) {
  const t = useTheme(), [w, on] = useWidth();
  return <View onLayout={on} style={[{ height: 10, width: width ?? '100%' }, style]}>{w > 0 && <Svg width={w} height={10}><Path d={wave(5, 2.6, 18, 1, w - 1)} stroke={colour ?? t.line} strokeWidth={thick} strokeLinecap="round" fill="none" /></Svg>}</View>;
}
export function WaveBar({ part }: { part: number }) {
  const t = useTheme(), [w, on] = useWidth(), p = useGlide(Math.min(1, Math.max(0, part)), 700, 0), end = 6 + (w - 12) * p;
  return <View onLayout={on} style={{ height: 26 }}>{w > 0 && <Svg width={w} height={26}>
    <Path d={wave(13, 4.5, 34, 6, w - 6)} stroke={t.edge} strokeWidth={11} strokeLinecap="round" fill="none" /><Path d={wave(13, 4.5, 34, 6, w - 6)} stroke={t.track} strokeWidth={8} strokeLinecap="round" fill="none" />
    {p > 0.005 && <Path d={wave(13, 4.5, 34, 6, end)} stroke={t.accent} strokeWidth={8} strokeLinecap="round" fill="none" />}</Svg>}</View>;
}

const SPRIG = 'M0 34C4 22 6 12 5 0M4 26C-6 25-10 19-11 12C-3 13 3 17 4 26ZM5 18C14 17 18 11 19 4C11 5 6 9 5 18ZM5 9C-2 8-5 3-5-3C1-2 5 2 5 9Z';
/** Sage gradient with a leaf pattern, a wavy lower edge and a blue highlight that runs along it when `run` changes. */
export function Hero({ children, run, box, style }: { children: React.ReactNode; run?: string | number; box?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme(), id = 'g' + useId().replace(/[^a-zA-Z0-9]/g, ''), [s, setS] = useState({ w: 0, h: 0 }), [lap, setLap] = useState(0), x = useGlide(lap, 1500, 0);
  useEffect(() => { setLap(l => l + 1); }, [run]);
  const { w, h } = s, y = h - 9, p = x >= lap ? 1 : x - Math.floor(x), at = p * (w + 130) - 130, a = Math.max(0, at), b = Math.min(w, at + 130);
  const shape = box ? '' : `M0 0H${w}V${y}${wave(y, 5, 52, 0, w).replace(/^M/, 'M')}`;
  const leaves: [number, number, number, number][] = []; for (let r = 0, yy = 18; yy < h - 20; yy += 62, r++) for (let xx = r % 2 ? 46 : 8; xx < w; xx += 84) leaves.push([xx, yy, (r * 47 + xx * 3) % 80 - 40, 0.8]);
  return <View onLayout={e => { const { width, height } = e.nativeEvent.layout; setS({ w: Math.round(width), h: Math.round(height) }); }} style={[box ? { borderRadius: 22, borderWidth: 1.5, borderColor: t.edge, overflow: 'hidden', padding: 18 } : { paddingBottom: 30, paddingHorizontal: PAD }, style]}>
    {w > 0 && <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}><Svg width={w} height={h}>
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="0.35" y2="1"><Stop offset="0" stopColor={t.heroA} /><Stop offset="1" stopColor={t.heroB} /></LinearGradient></Defs>
      <Path d={box ? `M0 0H${w}V${h}H0Z` : `${wave(y, 5, 52, 0, w)}L${w} 0L0 0Z`} fill={`url(#${id})`} />
      <G opacity={t.dark ? 0.2 : 0.26}>{leaves.map(([lx, ly, r, k]) => <Path key={`${lx}-${ly}`} d={SPRIG} transform={`translate(${lx} ${ly}) rotate(${r}) scale(${k})`} stroke={t.leaf} strokeWidth={1.4} fill="none" />)}</G>
      {!box && shape !== '' && <><Path d={wave(y, 5, 52, 0, w)} stroke={t.edge} strokeWidth={1.6} fill="none" />{b > a && p < 1 && <Path d={wave(y, 5, 52, a, b)} stroke={t.accent} strokeWidth={4.5} strokeLinecap="round" fill="none" />}</>}
    </Svg></View>}
    {children}
  </View>;
}

const ICON = { Diary: NotebookPen, Coach: Dumbbell, Progress: TrendingUp, You: CircleUserRound, 'Food shop': ShoppingBasket } as const;
/** Bottom menu. The food shop sits in its own sage corner behind a wiggly line. */
export function WaveTabs({ state, navigation }: BottomTabBarProps) {
  const t = useTheme(), i = useSafeAreaInsets(), [w, on] = useWidth(), H = 74 + i.bottom, n = state.routes.length, cell = w / n, x = useGlide(state.index + 0.5) * cell, cut = cell * (n - 1), y = 9;
  let side = ''; for (let k = y; k <= H; k += 3) side += `L${(cut + 4 * Math.sin((k / 22) * Math.PI * 2)).toFixed(1)} ${k}`;
  const seam = 'M' + side.slice(1);
  return <View onLayout={on} accessibilityRole="tablist" style={{ height: H, backgroundColor: t.bg }}>
    {w > 0 && <View pointerEvents="none" style={{ position: 'absolute' }}><Svg width={w} height={H}>
      <Path d={`${wave(y, 4.5, 46, 0, w)}L${w} ${H}L0 ${H}Z`} fill={t.field} />
      <Path d={`${wave(y, 4.5, 46, cut, w)}L${w} ${H}L${cut} ${H}${side.split('L').filter(Boolean).reverse().map(q => 'L' + q).join('')}Z`} fill={t.brandSoft} />
      <Path d={seam} stroke={t.edge} strokeWidth={1.4} fill="none" /><Path d={wave(y, 4.5, 46, 0, w)} stroke={t.edge} strokeWidth={1.6} fill="none" />
      <Path d={wave(y, 4.5, 46, Math.max(0, x - cell * 0.36), Math.min(w, x + cell * 0.36))} stroke={t.accent} strokeWidth={5} strokeLinecap="round" fill="none" /></Svg></View>}
    <View style={{ flexDirection: 'row', height: 74, paddingTop: 16 }}>{state.routes.map((r, k) => {
      const here = k === state.index, Icon = ICON[r.name as keyof typeof ICON];
      return <Pressable key={r.key} accessibilityRole="tab" accessibilityLabel={r.name} accessibilityState={{ selected: here }} onPress={() => { tap(); const e = navigation.emit({ type: 'tabPress', target: r.key, canPreventDefault: true }); if (!here && !e.defaultPrevented) navigation.navigate(r.name); }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
        <Icon size={23} color={here ? t.accent : t.ink} /><T size={13} w={here ? 'bold' : 'mid'} c={here ? t.accent : t.ink} style={{ lineHeight: 17 }}>{r.name}</T></Pressable>;
    })}</View>
  </View>;
}
