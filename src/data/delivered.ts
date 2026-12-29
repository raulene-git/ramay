/**
 * Changes that arrive with an update and add themselves, so nobody has to paste them in.
 * Each is used once, by the profile with that name. To send another, add one with a new id. This file is public, so keep anything private out of it.
 */
export interface Delivery { id: string; to: string; routine: string; protein?: number; coach?: boolean; gainKg: number; mins: number; /** upper body first for now */ upper?: boolean }
export const DELIVERIES: Delivery[] = [{
  id: '2026-12-29-upper-focus', to: 'Raul', protein: 150, coach: true, gainKg: 4, mins: 60, upper: true,
  routine: `Monday push
Incline dumbbell press 4 x 6-10 20-24kg each
Machine chest press 3 x 8-12 35-40kg
Seated DB shoulder press 3 x 8-12 12-16kg each
Dumbbell lateral raises 4 x 12-15 5-8kg each
Cable chest fly 2 x 12-15 Moderate
Triceps pushdowns 3 x 10-15 12-15kg

Wednesday pull
Lat pulldown 3 x 8-12 40-45kg
Chest-supported row 3 x 8-12 10-15kg per side
Seated cable row 3 x 10-12 Moderate
Reverse pec deck 3 x 12-15 20-25kg
EZ bar curls 3 x 8-12 15-20kg
Dumbbell hammer curls 3 x 10-12 8-10kg each

Thursday upper
Incline dumbbell press 3 x 8-12 20-24kg each
Assisted pull-ups 3 x 6-10 As needed
Machine chest fly 3 x 10-15 40-45kg
Chest-supported row 3 x 10-12 Moderate
Cable lateral raises 4 x 12-20 Light
Overhead triceps extension 3 x 10-15 12-15kg
Cable biceps curls 3 x 10-15 Moderate

Friday legs and core
Leg press 3 x 8-12 Moderate
Dumbbell Romanian deadlift 3 x 8-12 14-20kg each
Bulgarian split squats 2 x 10 each leg Bodyweight
Seated leg curl 3 x 10-15 Moderate
Calf raises 3 x 12-15 Moderate
Hanging knee raises 3 x 10-15 Bodyweight
Cable crunches 3 x 12-15 Moderate`,
}];
