/**
 * Everyday drinks the official UK table doesn't cover well, per 100ml:
 * [name, kcal, protein, carbs, sugars, fat, salt, servings, extra search words]
 * Beers, ciders and seltzers are typical for their strength (alcohol has 7 kcal per gram). Brands vary a little,
 * so use the brand search or the can when it matters. Add or change lines freely.
 */
export type Drink = [string, number, number, number, number, number, number, [string, number][], string];
const PINT: [string, number][] = [['Pint', 568], ['Half pint', 284], ['Can', 440], ['Bottle', 330]];
const BOTTLE: [string, number][] = [['Bottle', 330], ['Can', 440], ['Pint', 568], ['Half pint', 284]];
const SHOT: [string, number][] = [['Single', 25], ['Double', 50], ['Large single', 35]];
const CAN: [string, number][] = [['Can', 330], ['Bottle', 500], ['Glass', 250]];
const GLASS: [string, number][] = [['Glass', 200], ['On cereal', 125], ['Splash in tea', 30]];
export const DRINKS: Drink[] = [
  ['Lager, 4%', 33, 0.3, 2.5, 0.2, 0, 0.01, PINT, 'beer draught carling fosters coors carlsberg amstel bud light'],
  ['Lager, 5%', 42, 0.4, 3.3, 0.2, 0, 0.01, PINT, 'beer premium peroni heineken stella corona san miguel birra moretti madri cruzcampo budweiser asahi'],
  ['Pale ale or IPA, 4 to 5%', 41, 0.4, 3.2, 0.3, 0, 0.01, PINT, 'beer craft ale session brewdog punk camden neck oil beavertown'],
  ['Strong IPA, 6 to 7%', 58, 0.5, 4.5, 0.5, 0, 0.01, BOTTLE, 'beer craft ale double hazy'],
  ['Wheat beer, 5%', 45, 0.5, 4, 0.2, 0, 0.01, PINT, 'beer weissbier hefeweizen erdinger blue moon hoegaarden'],
  ['Alcohol free beer', 20, 0.3, 4.5, 1, 0, 0.01, BOTTLE, 'lager 0.0 zero heineken lucky saint guinness'],
  ['Fruit cider, 4%', 48, 0, 6.5, 6.5, 0, 0.01, [['Bottle', 500], ['Can', 330], ['Pint', 568]], 'kopparberg rekorderlig strawberry lime berries'],
  ['Hard seltzer, 4.5%', 29, 0, 1, 1, 0, 0.01, [['Can', 330], ['Slim can', 250]], 'white claw alcoholic sparkling'],
  ['Gin', 222, 0, 0, 0, 0, 0, SHOT, 'spirit g&t alcohol'], ['Vodka', 222, 0, 0, 0, 0, 0, SHOT, 'spirit alcohol'],
  ['Whisky', 222, 0, 0, 0, 0, 0, SHOT, 'spirit whiskey bourbon scotch alcohol'], ['Rum', 222, 0, 0, 0, 0, 0, SHOT, 'spirit alcohol'], ['Tequila', 222, 0, 0, 0, 0, 0, SHOT, 'spirit alcohol'],
  ['Gin and slimline tonic', 37, 0, 0.1, 0, 0, 0, [['Single', 175], ['Double', 200], ['Can', 250]], 'g&t diet alcohol'],
  ['Gin and tonic', 51, 0, 4, 4, 0, 0, [['Single', 175], ['Double', 200], ['Can', 250]], 'g&t alcohol'],
  ['Slimline tonic water', 1, 0, 0.1, 0, 0, 0, [['Small can', 150], ['Glass', 200]], 'diet mixer schweppes fever tree light'],
  ['Prosecco', 80, 0.1, 1.5, 1.2, 0, 0, [['Glass', 125], ['Bottle', 750]], 'sparkling wine champagne cava'],
  ['Aperol spritz', 78, 0, 8, 8, 0, 0, [['Glass', 200]], 'cocktail'], ['Espresso martini', 165, 0.2, 13, 13, 0, 0, [['Glass', 130]], 'cocktail'],
  ['Water', 0, 0, 0, 0, 0, 0, [['Glass', 250], ['Bottle', 500]], 'sparkling still tap'],
  ['Zero sugar energy drink', 3, 0, 0.5, 0, 0, 0.2, [['Can', 500], ['Small can', 250]], 'monster red bull sugar free ultra'],
  ['Zero sugar fizzy drink', 1, 0, 0.1, 0, 0, 0.02, CAN, 'diet fanta sprite 7up pepsi max tango lemonade dr pepper'],
  ['Oat milk, barista', 58, 1, 6.6, 3.4, 3, 0.1, GLASS, 'oatly dairy free'], ['Oat milk, unsweetened', 40, 0.6, 5.5, 0, 1.6, 0.1, GLASS, 'oatly dairy free'],
  ['Almond milk, unsweetened', 14, 0.4, 0.1, 0, 1.2, 0.13, GLASS, 'alpro dairy free'], ['Coconut milk drink', 20, 0.1, 2.7, 1.9, 0.9, 0.13, GLASS, 'alpro dairy free'],
  ['Lactose free semi-skimmed milk', 40, 3.6, 2.7, 2.7, 1.7, 0.1, GLASS, 'arla lactofree low fodmap'],
  ['Protein shake, whey with water', 38, 7, 0.8, 0.6, 0.6, 0.04, [['Shake', 330]], 'powder optimum myprotein'],
  ['Milkshake, chocolate', 75, 3.3, 10.5, 10, 2, 0.13, [['Bottle', 470], ['Glass', 250]], 'yazoo frijj'],
  ['Iced coffee, bottled', 65, 2.8, 9.3, 9, 1.8, 0.1, [['Cup', 220], ['Bottle', 330]], 'starbucks emmi latte'],
];
