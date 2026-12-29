/**
 * Exercises the coach knows. To add one, copy a line: id, name, main muscle, helpers, kit, how it's loaded, rep range, a cue, other names.
 * kit: 'home' needs nothing, 'dumbbells' needs a pair, 'gym' needs a gym. Order matters: the first match wins when a name is vague.
 */
export type Muscle = 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'quads' | 'hamstrings' | 'glutes' | 'calves' | 'core';
export const MUSCLES: Muscle[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core'];
export type Kit = 'home' | 'dumbbells' | 'gym';
export type Load = 'bar' | 'dumbbell' | 'machine' | 'body';
export interface Exercise { id: string; name: string; main: Muscle; also: Muscle[]; kit: Kit; load: Load; lo: number; hi: number; cue: string; aka: string[] }

const e = (id: string, name: string, main: Muscle, also: string, kit: Kit, load: Load, lo: number, hi: number, cue: string, aka = ''): Exercise =>
  ({ id, name, main, also: also ? (also.split(' ') as Muscle[]) : [], kit, load, lo, hi, cue, aka: aka ? aka.split(', ') : [] });

export const EXERCISES: Exercise[] = [
  // Chest
  e('bench', 'Bench press', 'chest', 'triceps shoulders', 'gym', 'bar', 6, 10, 'Shoulder blades back, bar to mid-chest, feet planted.', 'bench, barbell bench, flat bench, bench press'),
  e('db-bench', 'Dumbbell bench press', 'chest', 'triceps shoulders', 'dumbbells', 'dumbbell', 8, 12, 'Lower until you feel a stretch, then press up and slightly in.', 'dumbbell press, flat dumbbell press'),
  e('incline-db', 'Incline dumbbell press', 'chest', 'shoulders triceps', 'dumbbells', 'dumbbell', 8, 12, 'Bench at about 30 degrees, lower to the top of your chest.', 'incline press, incline dumbbell, incline bench'),
  e('chest-press', 'Machine chest press', 'chest', 'triceps shoulders', 'gym', 'machine', 8, 12, 'Handles level with mid-chest, control the way back.', 'chest press'),
  e('cable-fly', 'Cable fly', 'chest', '', 'gym', 'machine', 10, 15, 'Soft elbows, hug a barrel, pause when your hands meet.', 'cable chest fly, fly, flye'),
  e('machine-fly', 'Machine chest fly', 'chest', '', 'gym', 'machine', 10, 15, 'Elbows level with your chest, squeeze for a second.', 'machine fly, pec deck, pec fly, chest fly'),
  e('dip', 'Dips', 'chest', 'triceps shoulders', 'gym', 'body', 6, 12, 'Lean forward a little, stop when your upper arms are level.', 'dip, dips, chest dip'),
  e('press-up', 'Press-ups', 'chest', 'triceps shoulders', 'home', 'body', 8, 20, 'Body in one line, chest close to the floor.', 'press up, push up, pushup, press ups'),
  e('feet-up-press-up', 'Feet-up press-ups', 'chest', 'shoulders triceps', 'home', 'body', 8, 15, 'Feet on a sofa or step. Shifts work to the upper chest.', 'decline push up, decline press up'),
  // Back
  e('lat-pulldown', 'Lat pulldown', 'back', 'biceps', 'gym', 'machine', 8, 12, 'Pull elbows down to your ribs, let it stretch at the top.', 'pulldown, lat pull, pull down, lat pull down'),
  e('pull-up', 'Pull-ups', 'back', 'biceps', 'home', 'body', 4, 12, 'Start from a full hang, chest up. Use a band if you need one.', 'pull up, chin up, pullup, chinup'),
  e('assisted-pull-up', 'Assisted pull-ups', 'back', 'biceps', 'gym', 'machine', 6, 10, 'The kg here is the help you get, so less is harder. Work it down over time.', 'assisted pull up, band pull up'),
  e('cable-row', 'Seated cable row', 'back', 'biceps', 'gym', 'machine', 8, 12, 'Sit tall, pull to your belly button, squeeze for a second.', 'cable row, seated row, row, machine row'),
  e('bb-row', 'Barbell row', 'back', 'biceps', 'gym', 'bar', 6, 10, 'Hinge at the hips, flat back, bar to your lower ribs.', 'bent over row, barbell row, pendlay row'),
  e('chest-row', 'Chest-supported row', 'back', 'biceps', 'gym', 'machine', 8, 12, 'Chest stays on the pad so your lower back can rest.', 't bar row, chest supported row'),
  e('db-row', 'One-arm dumbbell row', 'back', 'biceps', 'dumbbells', 'dumbbell', 8, 12, 'Hand on a bench, drag the weight towards your hip.', 'dumbbell row, single arm row, one arm row'),
  e('bag-row', 'Backpack row', 'back', 'biceps', 'home', 'body', 10, 20, 'Load a rucksack with books or water, flat back, elbows to your hips.', 'backpack row, inverted row'),
  e('deadlift', 'Deadlift', 'back', 'hamstrings glutes', 'gym', 'bar', 4, 6, 'Bar over mid-foot, brace, push the floor away.', 'deadlift, conventional deadlift'),
  // Shoulders
  e('db-press', 'Dumbbell shoulder press', 'shoulders', 'triceps', 'dumbbells', 'dumbbell', 8, 12, 'Ribs down, press up without arching your back.', 'shoulder press, seated press, arnold press'),
  e('ohp', 'Overhead press', 'shoulders', 'triceps', 'gym', 'bar', 5, 8, 'Squeeze your glutes, head through at the top.', 'ohp, military press, barbell shoulder press'),
  e('lateral-raise', 'Lateral raise', 'shoulders', '', 'dumbbells', 'dumbbell', 12, 20, 'Lead with your elbows, stop at shoulder height, go light.', 'lateral raise, side raise, lat raise, side lateral raise'),
  e('cable-lateral', 'Cable lateral raise', 'shoulders', '', 'gym', 'machine', 12, 20, 'Cable at hand height or lower, lead with your elbow.', 'cable lateral raise, cable side raise'),
  e('bottle-raise', 'Bottle lateral raise', 'shoulders', '', 'home', 'body', 15, 25, 'Two full water bottles. Slow on the way down.', ''),
  e('face-pull', 'Face pull', 'shoulders', 'back', 'gym', 'machine', 12, 20, 'Rope to your forehead, thumbs back. Good for posture.', 'face pull, rear delt cable'),
  e('reverse-pec-deck', 'Reverse pec deck', 'shoulders', 'back', 'gym', 'machine', 12, 15, 'Chest on the pad, soft elbows, sweep your arms back.', 'reverse pec deck, rear delt machine, reverse machine fly'),
  e('rear-fly', 'Rear delt fly', 'shoulders', 'back', 'dumbbells', 'dumbbell', 12, 20, 'Bend over, arms out wide, light weight.', 'rear delt fly, reverse fly, rear delt'),
  e('pike', 'Pike press-ups', 'shoulders', 'triceps', 'home', 'body', 6, 15, 'Hips high, lower the top of your head towards the floor.', 'pike push up'),
  // Arms
  e('curl', 'Dumbbell curl', 'biceps', '', 'dumbbells', 'dumbbell', 8, 12, 'Elbows still, full stretch at the bottom.', 'curl, bicep curl, biceps curl, dumbbell curl'),
  e('ez-curl', 'Barbell curl', 'biceps', '', 'gym', 'bar', 8, 12, 'No swinging. Lower for two seconds.', 'ez bar curl, ez curl, barbell curl'),
  e('cable-curl', 'Cable biceps curl', 'biceps', '', 'gym', 'machine', 10, 15, 'Elbows by your sides, tension all the way down.', 'cable curl, cable bicep curl'),
  e('hammer', 'Hammer curl', 'biceps', '', 'dumbbells', 'dumbbell', 8, 12, 'Thumbs up all the way. Also builds the forearms.', 'hammer curl, hammer, dumbbell hammer curl'),
  e('incline-curl', 'Incline dumbbell curl', 'biceps', '', 'dumbbells', 'dumbbell', 8, 12, 'Lean back so your arms hang behind you.', 'incline curl'),
  e('bag-curl', 'Backpack curl', 'biceps', '', 'home', 'body', 10, 20, 'Hold the top handle with both hands.', ''),
  e('pushdown', 'Triceps pushdown', 'triceps', '', 'gym', 'machine', 10, 15, 'Elbows pinned to your sides, straighten fully.', 'tricep pushdown, pushdown, rope pushdown, tricep pulldown, tricep extension'),
  e('overhead-tri', 'Overhead triceps extension', 'triceps', '', 'dumbbells', 'dumbbell', 10, 15, 'Elbows point up, long stretch behind your head.', 'overhead tricep extension, overhead extension, skullcrusher, skull crusher'),
  e('close-press-up', 'Close-grip press-ups', 'triceps', 'chest', 'home', 'body', 6, 15, 'Hands under your chest, elbows in.', 'diamond push up, diamond press up'),
  // Legs
  e('squat', 'Squat', 'quads', 'glutes', 'gym', 'bar', 5, 8, 'Brace, sit between your hips, knees follow your toes.', 'squat, back squat, barbell squat'),
  e('hack', 'Hack squat', 'quads', 'glutes', 'gym', 'machine', 8, 12, 'Go as deep as you can with your back flat on the pad.', 'hack squat, smith squat, pendulum squat'),
  e('leg-press', 'Leg press', 'quads', 'glutes', 'gym', 'machine', 8, 12, "Lower back stays on the pad, don't lock your knees hard.", 'leg press'),
  e('goblet', 'Goblet squat', 'quads', 'glutes', 'dumbbells', 'dumbbell', 8, 15, 'Hold one dumbbell at your chest and sit deep.', 'goblet squat, dumbbell squat'),
  e('split-squat', 'Bulgarian split squat', 'quads', 'glutes', 'home', 'body', 8, 15, 'Back foot on a bench or sofa. Add dumbbells when 15 is easy.', 'split squat, bulgarian, lunge, walking lunge, lunges'),
  e('step-up', 'Step-ups', 'quads', 'glutes', 'home', 'body', 10, 20, 'Knee-high step, push through the whole foot.', 'step up'),
  e('leg-ext', 'Leg extension', 'quads', '', 'gym', 'machine', 10, 15, 'Pause at the top for a second.', 'leg extension'),
  e('rdl', 'Romanian deadlift', 'hamstrings', 'glutes back', 'gym', 'bar', 6, 10, 'Push your hips back until your hamstrings are tight, flat back.', 'rdl, romanian deadlift, stiff leg deadlift'),
  e('db-rdl', 'Dumbbell Romanian deadlift', 'hamstrings', 'glutes back', 'dumbbells', 'dumbbell', 8, 12, 'Weights slide down your thighs, hips go back.', 'dumbbell rdl, dumbbell deadlift'),
  e('leg-curl', 'Leg curl', 'hamstrings', '', 'gym', 'machine', 8, 15, 'Slow on the way back.', 'leg curl, hamstring curl, lying leg curl, seated leg curl'),
  e('slide-curl', 'Sliding leg curl', 'hamstrings', 'glutes', 'home', 'body', 6, 15, 'Heels on a towel or in socks, hips up, slide out and in.', ''),
  e('hip-thrust', 'Hip thrust', 'glutes', 'hamstrings', 'gym', 'bar', 8, 12, 'Chin tucked, squeeze at the top.', 'hip thrust, glute bridge'),
  e('one-leg-thrust', 'Single-leg hip thrust', 'glutes', 'hamstrings', 'home', 'body', 8, 20, 'Shoulders on the sofa, drive through one heel.', 'single leg hip thrust'),
  e('calf', 'Standing calf raise', 'calves', '', 'home', 'body', 10, 20, 'On a step, full stretch, pause at the top. Hold weight when 20 is easy.', 'calf raise, calves, calf'),
  e('calf-machine', 'Machine calf raise', 'calves', '', 'gym', 'machine', 10, 15, 'Full stretch at the bottom for a second.', 'seated calf raise, machine calf raise'),
  // Core
  e('leg-raise', 'Hanging leg raise', 'core', '', 'gym', 'body', 6, 15, 'Curl your hips up, no swinging. Bend your knees to start.', 'leg raise, knee raise, hanging knee raise'),
  e('cable-crunch', 'Cable crunch', 'core', '', 'gym', 'machine', 10, 15, 'Round down, bring ribs to hips.', 'cable crunch, ab crunch, crunch, abs, sit up'),
  e('dead-bug', 'Dead bug', 'core', '', 'home', 'body', 8, 15, 'Lower back pressed into the floor the whole time.', 'dead bug'),
];
export const BY_ID: Record<string, Exercise> = Object.fromEntries(EXERCISES.map(x => [x.id, x]));
