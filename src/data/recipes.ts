/**
 * Meals the food shop can pick from. One entry = one standard portion; the app scales each person's portion.
 * To add your own: copy a line, give it a new id, and use product ids from products.ts with grams per portion.
 * Diet suitability (vegetarian, halal, allergens...) is worked out from the ingredients.
 */
export type Slot = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export interface Recipe { id: string; name: string; slots: Slot[]; mins: number; ing: [string, number][]; steps: string[];
  /** only offered to people avoiding gluten */ gf?: boolean;
  /** made with lactose free dairy, only offered on a low FODMAP plan */ lf?: boolean }

const r = (id: string, name: string, slots: Slot[], mins: number, ing: string, ...steps: string[]): Recipe => ({
  id, name, slots, mins, steps,
  ing: ing.split(',').map(s => { const [a, g] = s.trim().split(' '); return [a, Number(g)] as [string, number]; }),
});
const B: Slot[] = ['breakfast'], L: Slot[] = ['lunch'], D: Slot[] = ['dinner'], S: Slot[] = ['snack'], LD: Slot[] = ['lunch', 'dinner'];

export const RECIPES: Recipe[] = [
  // Breakfast
  r('porridge-banana', 'Porridge with banana', B, 6, 'oats 50, milk 250, bananas 100', 'Simmer the oats in the milk for 5 minutes, stirring.', 'Slice the banana on top.'),
  r('porridge-pb', 'Peanut butter porridge', B, 6, 'oats 50, milk 250, peanut-butter 20', 'Simmer the oats in the milk for 5 minutes.', 'Stir through the peanut butter.'),
  r('vegan-porridge', 'Soya porridge with berries', B, 6, 'oats 55, soya-milk 280, frozen-berries 80', 'Simmer the oats in the soya milk for 5 minutes.', 'Warm the berries in the microwave and spoon over.'),
  r('overnight-oats', 'Overnight oats with berries', B, 5, 'oats 50, greek-yogurt 100, milk 100, frozen-berries 80', 'Mix everything in a tub.', 'Leave in the fridge overnight.'),
  r('yogurt-granola', 'Yogurt, granola and berries', B, 3, 'greek-yogurt 170, granola 45, frozen-berries 80', 'Layer in a bowl.'),
  r('skyr-oats-apple', 'High protein yogurt with oats and apple', B, 4, 'skyr 200, oats 35, apples 130, honey 10', 'Grate or chop the apple.', 'Mix with the yogurt and oats, drizzle with honey.'),
  r('eggs-toast', 'Scrambled eggs on toast', B, 8, 'eggs 114, bread 80, milk 20', 'Beat the eggs with the milk.', 'Scramble gently and pile onto toast.'),
  r('bacon-bagel', 'Bacon bagel', B, 10, 'bacon 60, bagels 85, cherry-tomatoes 50', 'Grill the bacon until cooked through.', 'Serve in a toasted bagel with the tomatoes.'),
  r('beans-toast', 'Beans on toast', ['breakfast', 'lunch'], 6, 'baked-beans 205, bread 80', 'Heat the beans until piping hot.', 'Pour over toast.'),
  r('wheat-biscuits-banana', 'Wheat biscuits, milk and banana', B, 2, 'wheat-biscuits 57, milk 200, bananas 100', 'Pour over the milk and slice in the banana.'),
  r('pb-banana-toast', 'Peanut butter and banana toast', B, 4, 'bread 80, peanut-butter 25, bananas 100', 'Toast the bread, spread and top.'),
  r('avo-egg-toast', 'Avocado and egg on toast', ['breakfast', 'lunch'], 10, 'avocados 70, eggs 57, bread 80', 'Boil or poach the egg.', 'Crush the avocado on toast and add the egg.'),
  // Lunch
  r('tuna-sweetcorn-wrap', 'Tuna and sweetcorn wrap', L, 5, 'tuna 102, sweetcorn 55, mayo 20, wraps 62, lettuce 40', 'Mix the tuna, sweetcorn and mayo.', 'Wrap up with the lettuce.'),
  r('chicken-salad-wrap', 'Chicken salad wrap', L, 15, 'chicken-breast 130, wraps 62, lettuce 40, cherry-tomatoes 60, mayo 15', 'Slice and fry the chicken until cooked through with no pink.', 'Wrap with the salad and mayo.'),
  r('chicken-rice-box', 'Chicken, rice and veg box', LD, 25, 'chicken-breast 150, long-grain 70, broccoli 90, soy-sauce 15, veg-oil 5', 'Boil the rice. Add the broccoli for the last 4 minutes.', 'Fry the sliced chicken until cooked through, then add the soy.'),
  r('ham-cheese-sandwich', 'Ham and cheese sandwich', L, 4, 'bread 80, ham 45, cheddar 25, cucumber 50, apples 130', 'Build the sandwich.', 'Have the apple on the side.'),
  r('hummus-pitta', 'Hummus and veg pittas', L, 6, 'pittas 120, hummus 70, carrots 80, cucumber 80', 'Toast the pittas and cut the veg into sticks.', 'Fill or dip.'),
  r('lentil-soup', 'Lentil and carrot soup', L, 30, 'red-lentils 65, carrots 120, onions 60, chopped-tomatoes 130, stock-cubes 4, bread 40', 'Soften the onion and carrot.', 'Add the lentils, tomatoes, stock and 400ml water. Simmer for 20 minutes.', 'Serve with bread.'),
  r('jacket-tuna', 'Jacket potato with tuna', L, 12, 'potatoes 300, tuna 102, mayo 20, sweetcorn 55, salad 40', 'Microwave the potato for 8 to 10 minutes until soft.', 'Fill with the tuna mix.'),
  r('jacket-beans-cheese', 'Jacket potato with beans and cheese', LD, 12, 'potatoes 300, baked-beans 205, cheddar 30', 'Microwave the potato for 8 to 10 minutes until soft.', 'Top with hot beans and cheese.'),
  r('feta-couscous', 'Feta and roast veg couscous', L, 25, 'couscous 65, feta 50, courgettes 100, peppers 100, veg-oil 7, lemons 10', 'Roast the chopped veg in the oil at 200C for 20 minutes.', 'Soak the couscous in boiling water for 5 minutes.', 'Mix with the feta and lemon.'),
  r('chickpea-couscous', 'Chickpea couscous salad', L, 10, 'couscous 65, chickpeas 120, cucumber 80, cherry-tomatoes 80, veg-oil 7, lemons 15', 'Soak the couscous in boiling water for 5 minutes.', 'Toss everything together with the oil and lemon.'),
  r('egg-mayo-sandwich', 'Egg mayo sandwich', L, 12, 'eggs 114, mayo 15, bread 80, lettuce 30', 'Boil the eggs for 9 minutes, then cool and mash with the mayo.', 'Build the sandwich.'),
  r('pesto-pasta-chicken', 'Chicken pesto pasta box', LD, 20, 'pasta 75, chicken-breast 120, pesto 25, cherry-tomatoes 80, spinach 40', 'Boil the pasta.', 'Fry the chicken until cooked through.', 'Mix with the pesto, tomatoes and spinach.'),
  r('halloumi-wrap', 'Halloumi and pepper wrap', L, 12, 'halloumi 70, wraps 62, peppers 80, salad 40, hummus 25', 'Fry the halloumi and pepper until golden.', 'Wrap with the salad and hummus.'),
  r('cottage-bagel', 'Cottage cheese and tomato bagel', ['breakfast', 'lunch'], 5, 'bagels 85, cottage-cheese 150, cherry-tomatoes 80', 'Toast the bagel and pile on the topping.'),
  // Dinner
  r('chilli', 'Beef chilli and rice', D, 35, 'beef-mince 125, kidney-beans 80, chopped-tomatoes 200, onions 65, long-grain 70, chilli-powder 3', 'Brown the mince and onion.', 'Add the chilli powder, tomatoes and beans. Simmer for 20 minutes.', 'Serve with rice.'),
  r('bean-chilli', 'Three bean chilli and rice', D, 30, 'kidney-beans 100, butter-beans 80, chopped-tomatoes 200, onions 65, peppers 75, long-grain 70, chilli-powder 3, veg-oil 5', 'Soften the onion and pepper in the oil.', 'Add the chilli powder, tomatoes and beans. Simmer for 20 minutes.', 'Serve with rice.'),
  r('bolognese', 'Spaghetti bolognese', D, 35, 'beef-mince 125, chopped-tomatoes 200, onions 65, carrots 60, tomato-puree 15, spaghetti 80, mixed-herbs 1', 'Brown the mince with the onion and grated carrot.', 'Add the tomatoes, puree and herbs. Simmer for 20 minutes.', 'Serve with spaghetti.'),
  r('turkey-bolognese', 'Turkey bolognese', D, 30, 'turkey-mince 125, pasta-sauce 125, onions 65, mushrooms 75, spaghetti 80', 'Brown the turkey and onion, cooking the turkey right through.', 'Add the mushrooms and sauce. Simmer for 15 minutes.', 'Serve with spaghetti.'),
  r('veggie-bolognese', 'Meat free bolognese', D, 25, 'meat-free-mince 110, chopped-tomatoes 200, onions 65, carrots 60, tomato-puree 15, spaghetti 80, mixed-herbs 1, veg-oil 5', 'Soften the onion and carrot in the oil.', 'Add the mince, tomatoes, puree and herbs. Simmer for 15 minutes.', 'Serve with spaghetti.'),
  r('chicken-curry', 'Chicken curry and rice', D, 30, 'chicken-thigh 150, curry-paste 25, onions 65, chopped-tomatoes 130, coconut-milk 70, basmati 70, spinach 40', 'Fry the onion and curry paste.', 'Add the chicken, tomatoes and coconut milk. Simmer for 20 minutes until the chicken is cooked through.', 'Stir in the spinach and serve with rice.'),
  r('chickpea-curry', 'Chickpea and spinach curry', D, 25, 'chickpeas 160, curry-paste 25, onions 65, chopped-tomatoes 130, coconut-milk 80, basmati 70, spinach 60', 'Fry the onion and curry paste.', 'Add everything but the spinach. Simmer for 15 minutes.', 'Stir in the spinach and serve with rice.'),
  r('dal', 'Red lentil dal and rice', D, 30, 'red-lentils 80, onions 65, curry-paste 20, chopped-tomatoes 100, spinach 50, basmati 65, veg-oil 5', 'Fry the onion and curry paste.', 'Add the lentils, tomatoes and 300ml water. Simmer for 20 minutes.', 'Stir in the spinach and serve with rice.'),
  r('fajitas', 'Chicken fajitas', D, 20, 'chicken-breast 150, wraps 124, peppers 110, onions 65, smoked-paprika 3, greek-yogurt 40, veg-oil 5', 'Fry the sliced chicken with the paprika until cooked through.', 'Add the pepper and onion for 5 minutes.', 'Serve in wraps with yogurt.'),
  r('salmon-potatoes', 'Salmon, potatoes and broccoli', D, 25, 'salmon 120, potatoes 250, broccoli 120, lemons 10', 'Boil the potatoes for 15 to 20 minutes. Steam the broccoli over the top.', 'Bake the salmon at 200C for 12 to 15 minutes.'),
  r('white-fish-chips', 'Baked fish, chips and peas', D, 28, 'white-fish 156, oven-chips 165, peas 100, veg-oil 5, lemons 10', 'Bake the chips following the packet.', 'Brush the fish with oil and bake until it flakes.', 'Serve with peas.'),
  r('fish-finger-dinner', 'Fish fingers, mash and peas', D, 25, 'fish-fingers 120, potatoes 260, milk 30, peas 100', 'Bake the fish fingers.', 'Boil and mash the potatoes with the milk.', 'Serve with peas.'),
  r('sausage-mash', 'Sausages, mash and veg', D, 30, 'sausages 114, potatoes 250, milk 30, mixed-veg 120', 'Grill the sausages until cooked through.', 'Boil and mash the potatoes with the milk.', 'Serve with the veg.'),
  r('roast-chicken-veg', 'Roast chicken thighs and veg tray', D, 40, 'chicken-thigh 170, potatoes 250, carrots 120, onions 65, veg-oil 8, mixed-herbs 1', 'Toss everything in the oil and herbs.', 'Roast at 200C for 35 minutes until the chicken is cooked through.'),
  r('chicken-stir-fry', 'Chicken noodle stir fry', D, 15, 'chicken-breast 140, noodles 65, peppers 80, broccoli 80, soy-sauce 20, garlic 4, veg-oil 5', 'Soak or boil the noodles.', 'Stir fry the chicken until cooked through, then add the veg and garlic.', 'Toss with the noodles and soy.'),
  r('prawn-stir-fry', 'Prawn egg-fried rice', D, 15, 'prawns 125, long-grain 75, eggs 57, peas 80, soy-sauce 15, garlic 4, veg-oil 7', 'Boil the rice and drain well.', 'Scramble the egg, add the rice, peas and garlic.', 'Add the prawns and soy, and cook until piping hot.'),
  r('tofu-stir-fry', 'Tofu and veg rice bowl', LD, 20, 'tofu 140, long-grain 75, broccoli 90, carrots 60, soy-sauce 20, garlic 4, veg-oil 7', 'Boil the rice.', 'Fry the cubed tofu until crisp, then add the veg and garlic.', 'Finish with the soy.'),
  r('tomato-pasta-tuna', 'Tuna and tomato pasta', LD, 18, 'pasta 85, tuna 102, pasta-sauce 125, sweetcorn 55, spinach 40', 'Boil the pasta.', 'Heat the sauce with the tuna, corn and spinach, then mix.'),
  r('mushroom-pasta', 'Creamy mushroom and spinach pasta', D, 18, 'pasta 85, mushrooms 130, spinach 60, soft-cheese 70, garlic 4, veg-oil 4', 'Boil the pasta.', 'Fry the mushrooms and garlic, wilt the spinach.', 'Stir in the soft cheese and pasta.'),
  r('mozz-pasta-bake', 'Tomato and mozzarella pasta bake', D, 35, 'pasta 80, chopped-tomatoes 200, mozzarella 62, onions 50, spinach 50, mixed-herbs 1', 'Boil the pasta.', 'Simmer the onion, tomatoes and herbs, then stir in the spinach.', 'Top with the mozzarella and bake at 200C for 15 minutes.'),
  r('pork-noodles', 'Pork mince noodles', D, 15, 'pork-mince 125, noodles 65, carrots 80, soy-sauce 20, garlic 4', 'Soak or boil the noodles.', 'Brown the pork until cooked through. Add the garlic and grated carrot.', 'Toss with the noodles and soy.'),
  r('burgers-wedges', 'Homemade burgers and wedges', D, 40, 'beef-mince 125, potatoes 250, pittas 60, lettuce 30, cherry-tomatoes 60, veg-oil 6', 'Roast the wedges in the oil at 200C for 35 minutes.', 'Shape the mince and fry until no pink remains.', 'Serve in a toasted pitta with salad.'),
  r('sweet-potato-bean', 'Loaded sweet potato with beans and feta', LD, 15, 'sweet-potatoes 280, kidney-beans 100, feta 40, salad 40', 'Microwave the sweet potato for 8 to 10 minutes until soft.', 'Fill with warm beans and crumble over the feta.'),
  r('omelette', 'Cheese and mushroom omelette with chips', D, 25, 'eggs 171, cheddar 25, mushrooms 75, oven-chips 135, salad 40', 'Bake the chips.', 'Fry the mushrooms, pour in the beaten eggs and cook until set.', 'Add the cheese and fold.'),
  // Gluten free versions, only offered when someone avoids gluten
  { ...r('gf-porridge', 'Gluten free porridge with banana', B, 6, 'gf-oats 50, milk 250, bananas 100', 'Simmer the oats in the milk for 5 minutes, stirring.', 'Slice the banana on top.'), gf: true },
  { ...r('gf-soya-porridge', 'Gluten free soya porridge with berries', B, 6, 'gf-oats 55, soya-milk 280, frozen-berries 80', 'Simmer the oats in the soya milk for 5 minutes.', 'Warm the berries and spoon over.'), gf: true },
  { ...r('gf-pb-porridge', 'Gluten free peanut butter porridge', B, 6, 'gf-oats 50, soya-milk 260, peanut-butter 20', 'Simmer the oats in the soya milk for 5 minutes.', 'Stir through the peanut butter.'), gf: true },
  { ...r('gf-almond-porridge', 'Gluten free almond and apple porridge', B, 7, 'gf-oats 50, soya-milk 260, almonds 15, apples 130', 'Simmer the oats in the soya milk for 5 minutes.', 'Chop the apple and almonds and scatter over.'), gf: true },
  { ...r('gf-pb-banana', 'Peanut butter and banana gluten free toast', B, 4, 'gf-bread 72, peanut-butter 25, bananas 100', 'Toast the bread, spread and top.'), gf: true },
  { ...r('gf-eggs-toast', 'Scrambled eggs on gluten free toast', B, 8, 'eggs 114, gf-bread 72, cherry-tomatoes 80', 'Scramble the eggs gently and pile onto toast with the tomatoes.'), gf: true },
  { ...r('gf-skyr', 'High protein yogurt with gluten free oats', B, 4, 'skyr 200, gf-oats 35, apples 130, honey 10', 'Grate the apple and mix everything together.'), gf: true },
  { ...r('gf-tuna-pasta', 'Gluten free tuna and tomato pasta', LD, 18, 'gf-pasta 85, tuna 102, pasta-sauce 125, sweetcorn 55, spinach 40', 'Boil the pasta.', 'Heat the sauce with the tuna, corn and spinach, then mix.'), gf: true },
  { ...r('gf-bean-pasta', 'Gluten free bean and tomato pasta', LD, 20, 'gf-pasta 85, butter-beans 120, chopped-tomatoes 200, onions 50, spinach 50, veg-oil 6, mixed-herbs 1', 'Boil the pasta.', 'Soften the onion in the oil, add the tomatoes, beans and herbs, and simmer for 10 minutes.', 'Stir in the spinach and pasta.'), gf: true },
  r('rice-bean-bowl', 'Rice, bean and avocado bowl', LD, 20, 'long-grain 70, kidney-beans 120, sweetcorn 55, avocados 70, cherry-tomatoes 80, lemons 15', 'Boil the rice.', 'Top with warm beans, sweetcorn, avocado and tomatoes, and squeeze over the lemon.'),
  // Low FODMAP friendly. The ones marked lf only appear when someone needs them; the rest suit anyone
  { ...r('lf-porridge', 'Lactose free porridge with banana', B, 6, 'oats 50, lf-milk 250, bananas 100', 'Simmer the oats in the milk for 5 minutes, stirring.', 'Slice a firm banana on top.'), lf: true },
  { ...r('lf-gf-porridge', 'Gluten and lactose free porridge with orange', B, 6, 'gf-oats 50, lf-milk 250, oranges 140', 'Simmer the oats in the milk for 5 minutes, stirring.', 'Serve with orange segments.'), lf: true },
  { ...r('lf-yogurt-oats', 'Lactose free yogurt with oats and orange', B, 4, 'lf-yogurt 180, oats 40, oranges 140', 'Segment the orange and mix everything together.'), lf: true },
  { ...r('water-porridge', 'Peanut butter and banana porridge', B, 6, 'oats 55, peanut-butter 25, bananas 100', 'Simmer the oats in 300ml water for 5 minutes.', 'Stir in the peanut butter and top with a firm banana.'), lf: true },
  { ...r('water-gf-porridge', 'Gluten free peanut butter and banana porridge', B, 6, 'gf-oats 55, peanut-butter 25, bananas 100', 'Simmer the oats in 300ml water for 5 minutes.', 'Stir in the peanut butter and top with a firm banana.'), lf: true },
  { ...r('rice-cake-breakfast', 'Rice cakes with peanut butter and banana', B, 3, 'rice-cakes 32, peanut-butter 30, bananas 100', 'Spread and slice a firm banana on top.'), lf: true },
  r('egg-veg-rice', 'Egg fried rice with carrot and spinach', LD, 18, 'long-grain 70, eggs 114, carrots 80, spinach 60, soy-sauce 15, veg-oil 7', 'Boil the rice and drain well.', 'Scramble the eggs in the oil, then add grated carrot and the rice.', 'Stir in the spinach and soy.'),
  r('feta-rice-salad', 'Feta and cucumber rice salad', L, 15, 'long-grain 65, feta 60, cucumber 100, spinach 40, veg-oil 7, lemons 15', 'Boil the rice, then cool it quickly under cold water.', 'Mix with everything else.'),
  r('jacket-cheddar', 'Jacket potato with cheddar and salad', L, 12, 'potatoes 300, cheddar 45, salad 40, cucumber 60', 'Microwave the potato for 8 to 10 minutes until soft.', 'Top with the cheese and serve with the salad.'),
  r('tofu-noodle-salad', 'Tofu and rice noodle salad', L, 15, 'tofu 140, rice-noodles 65, carrots 80, cucumber 80, soy-sauce 15, lemons 10, veg-oil 5', 'Soak the noodles in boiling water, then drain.', 'Fry the cubed tofu until crisp.', 'Toss with the veg, soy and lemon.'),
  r('tofu-rice-noodles', 'Tofu and green bean rice noodles', D, 18, 'tofu 160, rice-noodles 75, carrots 80, green-beans 80, soy-sauce 20, veg-oil 8', 'Soak the noodles in boiling water, then drain.', 'Fry the cubed tofu until crisp, add the veg and cook for 5 minutes.', 'Toss with the noodles and soy.'),
  r('tofu-tomato-rice', 'Smoky tofu and tomato rice', LD, 25, 'tofu 150, chopped-tomatoes 200, long-grain 70, spinach 60, smoked-paprika 2, veg-oil 7', 'Boil the rice.', 'Fry the tofu with the paprika, add the tomatoes and simmer for 10 minutes.', 'Stir in the spinach and serve with the rice.'),
  r('feta-frittata', 'Courgette and feta frittata with potatoes', D, 30, 'eggs 114, feta 40, courgettes 120, potatoes 230, veg-oil 6', 'Boil the potatoes.', 'Fry the courgettes, pour in the beaten eggs and crumble over the feta.', 'Cook gently, then grill until set.'),
  r('chicken-green-beans', 'Roast chicken, potatoes and green beans', D, 35, 'chicken-breast 160, potatoes 250, carrots 100, green-beans 80, veg-oil 8, mixed-herbs 1', 'Roast the potatoes and carrots in the oil and herbs at 200C for 15 minutes.', 'Add the chicken and roast for 20 minutes more until cooked through.', 'Steam the beans.'),
  { ...r('gf-courgette-pasta', 'Gluten free courgette and mozzarella pasta', LD, 20, 'gf-pasta 85, chopped-tomatoes 200, mozzarella 62, courgettes 100, mixed-herbs 1, veg-oil 5', 'Boil the pasta.', 'Fry the courgettes, add the tomatoes and herbs, and simmer for 10 minutes.', 'Stir in the pasta and mozzarella.'), gf: true },
  // Snacks
  r('cheddar-rice-cakes', 'Rice cakes and cheddar', S, 2, 'rice-cakes 24, cheddar 30', 'Slice and stack.'),
  r('orange-banana', 'Orange and a banana', S, 2, 'oranges 140, bananas 100', 'Peel and eat.'),
  r('skyr-honey', 'High protein yogurt and honey', S, 1, 'skyr 170, honey 8', 'Spoon and drizzle.'),
  r('apple-pb', 'Apple and peanut butter', S, 2, 'apples 130, peanut-butter 20', 'Slice and dip.'),
  r('almonds', 'Almonds and a banana', S, 1, 'almonds 25, bananas 100', 'Grab and go.'),
  r('carrot-hummus', 'Carrot sticks and hummus', S, 3, 'carrots 100, hummus 50', 'Slice and dip.'),
  r('cottage-rice-cakes', 'Rice cakes and cottage cheese', S, 2, 'rice-cakes 24, cottage-cheese 100', 'Spread and eat.'),
  r('banana-milk', 'Banana and a glass of milk', S, 1, 'bananas 100, milk 250', 'That is it.'),
  r('boiled-eggs', 'Two boiled eggs', S, 10, 'eggs 114', 'Boil for 8 minutes.'),
  r('pb-rice-cakes', 'Peanut butter rice cakes', S, 2, 'rice-cakes 24, peanut-butter 20', 'Spread and eat.'),
  r('toast-honey', 'Toast and honey', S, 3, 'bread 40, honey 12', 'Toast and spread.'),
  r('soya-berries', 'Berry soya shake', S, 3, 'soya-milk 300, frozen-berries 100, oats 20', 'Blend until smooth.'),
];
