import type { Delivery } from '../data/delivered';
import type { AccountData } from '../store/app';
import { coached } from './coach';
import { dayKey } from './nutrition';
import { emptyTraining, parseRoutine, withRoutines } from './training';

type Got = Pick<AccountData, 'body' | 'training' | 'got'>;
/** What a delivery changes for this person, or null when there's nothing left to do. The plan and the targets are tracked apart, because targets need a goal first. */
export function deliver(d: Got, x: Delivery, today = dayKey()): Got | null {
  const got = d.got ?? [], plan = x.id + ':plan', aims = x.id + ':aims', out: Got = { body: d.body, training: d.training, got: [...got] };
  if (!got.includes(plan)) {
    const routines = parseRoutine(x.routine), t = d.training ?? emptyTraining(), days = routines.flatMap(r => r.day ?? []);
    // Already pasted in by hand: leave it, with any changes made since.
    if (!routines.every(r => t.routines.some(o => o.own && o.day === r.day))) out.training = { ...t, ...withRoutines({ ...t, setup: t.setup ?? { days, kit: 'gym', level: 'back', mins: x.mins, gainKg: x.gainKg, start: today } }, routines) };
    if (x.upper && out.training?.setup && !out.training.setup.upper) out.training = { ...out.training, setup: { ...out.training.setup, upper: true } };
    out.got!.push(plan);
  }
  if (!got.includes(aims) && d.body) { out.body = { ...(x.coach ? coached(d.body, today) : d.body), ...(x.protein && !d.body.customProtein ? { customProtein: x.protein } : {}) }; out.got!.push(aims); }
  return out.got!.length > got.length ? out : null;
}
