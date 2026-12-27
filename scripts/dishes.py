"""Dishes worked out from ingredients in the UK food table, plus everyday foods taken from the middle value of real products."""
# ingredient: UK table code, or its own figures (kcal, protein, carbs, sugars, fat, sat, fibre, salt)
ING = {
 'pork': '18-218', 'porkfat': '18-206', 'beef': '18-077', 'beeflean': '18-006', 'chicken': '18-488', 'chickskin': '18-293', 'lamb': '18-170', 'lambmince': '18-481', 'liver': '18-411', 'bacon': '19-016', 'tripe': '18-428',
 'mincepork': (220,17.5,0,0,16.6,6.2,0,.16), 'mincebeef': (209,19.7,0,0,14.5,6.4,0,.2), 'smokedsaus': (300,14,2,.8,26,9.8,.3,2.2), 'cabanos': (330,19,2,.8,27,10,.3,2.6),
 'rice': '11-863', 'cabbage': '13-509', 'saurk': '13-336', 'onion': '13-499', 'carrot': '13-496', 'puree': '13-531', 'tomato': '13-518', 'pepper': '13-524', 'aub': '13-161', 'beans': '13-087', 'polenta': '11-011', 'semolina': '11-903',
 'flour': (352,10,76,1.5,1.3,.2,4,0), 'milk': (63,3.4,4.6,4.6,3.6,2.3,0,.11), 'cream': (205,2.8,3.4,3.4,20,12.5,0,.1), 'whip': (330,2,2.6,2.6,35,22,0,.06), 'feta': '12-525', 'curd': (110,13,3.5,3.5,4.8,3,0,.3), 'cascaval': '12-358', 'egg': '12-937', 'yolk': '12-939', 'oil': '17-045', 'butter': '17-685', 'lard': '17-010',
 'sugar': '17-063', 'walnut': '14-879', 'yeast': '17-378', 'potato': '13-489', 'mush': (7,1,.3,.3,.2,.1,1.1,0), 'celeriac': '13-219', 'parsley': '13-844', 'cocoa': '12-545', 'delight': '17-122', 'raisin': '14-393', 'apple': '14-362', 'pumpkin': '13-326', 'plum': '14-372', 'cherry': '14-382', 'jam': '17-688', 'mayo': '17-654', 'peas': '13-439', 'corn': '13-529', 'bread': '11-1145', 'carp': '16-172', 'fishroe': '16-299', 'mack': '16-414', 'honey': '17-050', 'mozz': '12-360', 'softch': '12-551', 'yog': '12-184', 'spinach': '13-521', 'garlic': '13-244', 'gherkin': '13-246', 'pasta': '11-715', 'cuc': (14,1,1.2,1.2,.6,.1,.7,0), 'olive': '14-340', 'biscuit': (460,6.5,72,20,16,7,2.4,.7), 'choc': (510,5,60,57,28,17,6,.02), 'salt': (0,0,0,0,0,0,0,100), 'water': (0,0,0,0,0,0,0,0), 'poppy': (556,20.5,19,3,44,4.9,20,.05), 'filo': '11-855', 'puff': (390,5.5,36,1.2,24.5,11,1.8,.9), 'lentil': '13-661', 'chickpea': '13-670', 'tahini': '14-847', 'oliveoil': '17-038', 'coconut': '14-889', 'prawn': '16-387', 'white': (52,11,.3,.3,.1,0,0,.4), 'gbeans': (24,1.9,3.1,2.3,.5,.1,3.4,0), 'cooked': '11-1129', 'nood': '11-941', 'ricecook': '11-862', 'soy': '17-721', 'peanut': (607,23,13,5,51,9.5,6,.8), 'tuna': '16-399', 'salmon': (217,20.4,0,0,15,2.6,0,.12), 'tofu': (118,12.6,1,.5,7,1,.5,.03), 'avocado': '14-386', 'lettuce': (14,1.2,1.4,1.4,.1,0,1.5,0), 'tortilla': (300,8,50,2,7,3,2.7,1.1), 'pitta': (255,9,52,2.5,1.3,.2,2.5,1), 'cheddar': '12-346', 'parm': (415,36,.9,.9,29.7,19.3,0,1.8), 'mascar': '12-490',
}
# name | other words to search by | v / vg / f(ish) / '' | serving label, g | cooked weight / raw weight | ingredient grams
RO = """
Sarmale (stuffed cabbage rolls)|sarmale in foi de varza cabbage roll|| 3 rolls,240|0.92|mincepork 700 bacon 100 rice 120 onion 200 oil 30 puree 60 saurk 650 water 60 salt 9
Sarmale in foi de vita (stuffed vine leaves)|dolma dolmades|| 5 rolls,200|0.92|mincepork 700 rice 130 onion 200 oil 30 puree 50 spinach 400 water 200 salt 8
Vegetarian sarmale (sarmale de post)|sarmale de post mushroom cabbage rolls meat free|vg|3 rolls,240|0.95|rice 220 mush 400 onion 200 carrot 150 oil 60 puree 60 saurk 900 water 350 salt 8
Mici (mititei, grilled skinless sausages)|mititei mic grilled skinless sausage|| One mic,55|0.74|mincebeef 500 mincepork 400 porkfat 100 garlic 25 water 120 salt 14
Ciorba de burta (tripe soup)|tripe soup|| Bowl,400|0.95|tripe 700 cream 250 yolk 60 carrot 100 celeriac 80 garlic 40 oil 25 water 1100 salt 14
Ciorba de perisoare (meatball soup)|meatball soup bors|| Bowl,400|0.95|mincepork 400 rice 50 egg 50 carrot 150 onion 100 pepper 80 puree 40 oil 20 water 1300 salt 13
Ciorba radauteana (chicken and sour cream soup)|radauteana chicken soup sour cream|| Bowl,400|0.95|chicken 500 cream 250 yolk 60 carrot 150 onion 100 garlic 30 oil 15 water 1100 salt 13
Ciorba de vacuta (beef and vegetable soup)|vacuta beef soup bors|| Bowl,400|0.92|beef 400 potato 250 carrot 150 onion 100 gbeans 150 puree 40 pepper 80 oil 15 water 1200 salt 13
Ciorba de pui (chicken soup)|chicken sour soup|| Bowl,400|0.94|chicken 400 carrot 150 onion 100 celeriac 80 potato 150 oil 10 water 1300 salt 12
Ciorba de legume (vegetable soup)|vegetable sour soup de post|vg|Bowl,400|0.95|potato 250 carrot 200 onion 120 gbeans 150 pepper 100 peas 100 puree 40 oil 30 water 1200 salt 12
Ciorba de fasole cu afumatura (bean soup with smoked meat)|fasole afumatura bean soup smoked|| Bowl,400|0.94|beans 600 smokedsaus 200 onion 120 carrot 150 puree 40 oil 20 water 1000 salt 8
Ciorba de fasole (bean soup)|bean soup de post|vg|Bowl,400|0.94|beans 650 onion 120 carrot 150 puree 40 oil 30 water 1000 salt 12
Ciorba de potroace|giblet soup potroace|| Bowl,400|0.94|chicken 350 liver 100 saurk 250 rice 40 carrot 120 onion 100 oil 15 water 1100 salt 8
Bors de peste (fish soup)|fish soup bors peste storceag|f|Bowl,400|0.95|carp 500 onion 120 carrot 120 tomato 250 pepper 80 oil 20 water 1200 salt 13
Supa cu galuste (dumpling soup)|semolina dumpling soup galuste|| Bowl,400|0.95|chicken 150 semolina 100 egg 100 carrot 150 onion 80 oil 15 water 1400 salt 12
Supa crema de legume (cream of vegetable soup)|supa crema vegetable|v|Bowl,350|0.95|potato 300 carrot 250 onion 100 celeriac 100 cream 100 butter 20 water 800 salt 9
Mamaliga (polenta)|mamaliga polenta cornmeal malai|vg|Portion,250|0.93|polenta 250 water 1050 salt 8
Mamaliga cu branza si smantana|mamaliga branza smantana polenta cheese sour cream|v|Portion,350|0.96|polenta 200 water 850 salt 4 feta 250 cream 200 butter 30
Bulz (polenta with cheese)|bulz mamaliga cheese|v|Portion,300|0.93|polenta 200 water 800 cascaval 100 feta 200 butter 50 cream 80 salt 3
Tochitura moldoveneasca|tochitura pork stew mamaliga|| Portion,300|0.7|pork 700 smokedsaus 250 lard 30 onion 100 puree 60 water 200 salt 6
Tocanita de pui (chicken stew)|tocana chicken stew|| Portion,300|0.8|chicken 700 onion 250 pepper 200 puree 60 oil 40 water 350 salt 9
Tocanita de vita (beef stew)|tocana gulas beef stew|| Portion,300|0.75|beef 700 onion 300 pepper 150 carrot 150 puree 60 oil 35 water 400 salt 9
Tocanita de ciuperci (mushroom stew)|ciulama tocana mushroom stew|vg|Portion,250|0.7|mush 900 onion 250 pepper 150 puree 50 oil 50 water 150 salt 8
Ciulama de pui|ciulama chicken white sauce|| Portion,300|0.85|chicken 600 flour 50 milk 500 butter 50 onion 80 salt 8
Ciulama de ciuperci|ciulama mushroom white sauce|v|Portion,300|0.8|mush 800 flour 50 milk 500 butter 50 onion 80 salt 8
Pilaf cu pui (chicken pilaf)|pilaf orez chicken rice|| Portion,300|0.88|chickskin 600 rice 300 onion 120 carrot 120 oil 40 water 800 salt 10
Ostropel de pui|ostropel chicken garlic tomato|| Portion,300|0.78|chickskin 900 puree 100 garlic 40 oil 30 flour 20 water 400 salt 9
Ardei umpluti (stuffed peppers)|ardei umpluti stuffed pepper|| 2 peppers,350|0.88|pepper 900 mincepork 600 rice 120 onion 150 puree 80 oil 30 water 400 salt 9
Ardei umpluti de post (vegetarian stuffed peppers)|ardei umpluti de post stuffed pepper vegetarian|vg|2 peppers,350|0.9|pepper 900 rice 200 mush 300 carrot 150 onion 150 puree 80 oil 50 water 450 salt 9
Varza calita (braised cabbage)|varza calita braised cabbage|vg|Portion,250|0.68|cabbage 1300 onion 150 oil 70 puree 60 water 150 salt 9
Varza a la Cluj|varza cluj layered cabbage mince|| Portion,350|0.8|saurk 900 mincepork 600 rice 120 cream 300 onion 150 oil 30 water 200 salt 4
Fasole cu ciolan (beans with smoked ham hock)|iahnie ciolan afumat|| Portion,400|0.88|beans 900 pork 350 bacon 100 onion 150 puree 50 oil 25 water 300 salt 12
Fasole batuta (Romanian bean dip)|fasole batuta bean dip|vg|Portion,120|0.95|beans 600 oil 80 onion 150 garlic 15 puree 20 salt 7
Iahnie de fasole (baked beans, Romanian style)|iahnie bean stew|vg|Portion,300|0.85|beans 900 onion 200 carrot 120 puree 60 oil 50 water 350 salt 10
Mancare de cartofi (potato stew)|mancare cartofi potato stew|vg|Portion,300|0.85|potato 1000 onion 150 pepper 120 puree 50 oil 45 water 450 salt 10
Mancare de mazare (pea stew)|mancare mazare pea stew|vg|Portion,300|0.85|peas 800 onion 120 carrot 150 puree 40 oil 40 flour 10 water 350 salt 8
Mancare de spanac (creamed spinach)|spanac creamed spinach|v|Portion,250|0.75|spinach 1000 milk 250 flour 25 butter 25 garlic 15 oil 15 salt 7
Ghiveci de legume (vegetable stew)|ghiveci vegetable stew|vg|Portion,300|0.8|potato 300 aub 250 pepper 200 carrot 200 cabbage 200 gbeans 150 tomato 300 onion 120 oil 60 salt 10
Musaca de cartofi (potato moussaka)|musaca moussaka potato mince|| Portion,350|0.85|potato 1000 mincepork 500 onion 150 egg 150 cream 200 oil 40 cascaval 80 salt 10
Musaca de vinete (aubergine moussaka)|musaca moussaka aubergine|| Portion,350|0.78|aub 1000 mincebeef 500 onion 150 egg 100 milk 300 flour 30 cascaval 80 oil 90 puree 60 salt 10
Snitel de pui (chicken schnitzel)|snitel schnitzel|| One schnitzel,150|0.88|chicken 600 egg 100 flour 60 bread 90 oil 90 salt 7
Snitel de porc (pork schnitzel)|snitel schnitzel pork|| One schnitzel,150|0.86|pork 600 egg 100 flour 60 bread 90 oil 90 salt 7
Chiftele (Romanian meatballs)|chiftele parjoale meatballs|| 3 meatballs,120|0.8|mincepork 600 potato 150 onion 120 egg 60 bread 60 oil 70 salt 9
Chiftele marinate (meatballs in tomato sauce)|chiftele marinate meatballs tomato|| Portion,300|0.88|mincepork 600 rice 40 onion 150 egg 60 bread 50 oil 60 puree 120 water 500 salt 11
Parjoale moldovenesti|parjoale fried patties|| 2 patties,140|0.8|mincepork 400 mincebeef 200 potato 150 onion 120 egg 60 bread 80 oil 80 salt 9
Drob de miel (lamb haggis loaf)|drob lamb loaf easter|| Slice,120|0.8|liver 500 lamb 350 egg 250 onion 150 spinach 60 oil 30 salt 10
Friptura de porc (roast pork)|friptura roast pork|| Portion,150|0.68|pork 1000 oil 30 garlic 20 salt 9
Ceafa de porc la gratar (grilled pork neck)|ceafa pork neck steak|| One steak,170|0.72|porkfat 700 pork 300 salt 9
Jumari (pork scratchings, Romanian)|jumari greaves crackling|| Handful,40|0.64|bacon 300 lard 100 pork 100 salt 4
Slanina (cured pork fat)|slanina pork fat bacon|| 2 slices,40|1|lard 740 porkfat 230 salt 25
Pomana porcului|pomana porcului fried pork|| Portion,200|0.7|pork 700 smokedsaus 200 lard 50 garlic 20 salt 7
Piftie (racituri, pork aspic)|piftie racituri aspic|| Portion,200|0.95|pork 450 garlic 30 water 650 salt 9
Saramura de crap (carp in brine)|saramura carp fish|f|Portion,300|0.85|carp 800 tomato 300 pepper 150 garlic 20 oil 20 water 200 salt 14
Crap prajit (fried carp)|crap prajit fried carp|f|Portion,180|0.82|carp 700 polenta 60 oil 60 salt 8
Salata de boeuf|salata boeuf russian potato salad|| Portion,200|1|potato 600 carrot 250 peas 200 gherkin 250 beeflean 250 mayo 350 salt 5
Salata de boeuf without meat|salata boeuf vegetariana russian potato salad|v|Portion,200|1|potato 650 carrot 280 peas 250 gherkin 250 mayo 350 salt 5
Salata de vinete (aubergine dip)|salata vinete eggplant aubergine dip|v|Portion,100|0.8|aub 1000 oil 60 mayo 80 onion 80 salt 7
Zacusca|zacusca vegetable spread aubergine pepper|vg|2 tablespoons,40|0.62|aub 1000 pepper 900 onion 500 puree 180 oil 260 salt 18
Zacusca cu fasole (bean zacusca)|zacusca fasole bean spread|vg|2 tablespoons,40|0.68|beans 700 pepper 800 onion 400 puree 160 oil 220 salt 16
Zacusca de ciuperci (mushroom zacusca)|zacusca ciuperci mushroom spread|vg|2 tablespoons,40|0.6|mush 1000 pepper 700 onion 400 puree 160 oil 220 salt 16
Salata de icre (fish roe dip)|salata icre taramasalata roe|f|2 tablespoons,50|1|fishroe 100 oil 420 water 90 onion 60 bread 40 salt 6
Salata orientala (potato salad with egg)|salata orientala potato egg olive|v|Portion,250|1|potato 900 egg 250 onion 120 olive 120 oil 70 salt 7
Salata bulgareasca|salata bulgareasca ham egg cheese|| Portion,300|1|lettuce 200 tomato 250 cuc 200 egg 150 pork 120 feta 150 oil 30 salt 3
Salata de varza (cabbage salad)|salata varza slaw|vg|Portion,150|1|cabbage 600 oil 35 carrot 80 salt 5
Salata de cruditati|cruditati salad|vg|Portion,200|1|cabbage 300 carrot 150 cuc 200 tomato 250 pepper 100 oil 35 salt 5
Muraturi (pickles)|muraturi gogonele castraveti pickles|vg|Portion,100|1|gherkin 700 cabbage 200 carrot 60 salt 12
Mujdei (garlic sauce)|mujdei garlic sauce|vg|Tablespoon,15|1|garlic 60 oil 40 water 100 salt 4
Oua umplute (devilled eggs)|oua umplute stuffed devilled eggs|v|2 halves,80|1|egg 500 mayo 110 salt 3
Omleta taraneasca (country omelette)|omleta taraneasca omelette sausage|| Portion,250|0.88|egg 400 smokedsaus 100 onion 80 pepper 80 feta 60 oil 25 salt 3
Papanasi with sour cream and jam|papanasi prajiti doughnut cheese dumpling|v|One papanas,180|0.93|curd 500 flour 300 egg 120 sugar 80 oil 110 cream 300 jam 200 salt 2
Papanasi fierti (boiled cheese dumplings)|papanasi fierti boiled dumplings|v|3 dumplings,200|1|curd 600 semolina 120 egg 120 sugar 60 bread 100 butter 40 cream 100 salt 1
Cozonac cu nuca (walnut sweet bread)|cozonac walnut sweet bread|v|Slice,70|0.88|flour 1000 milk 380 sugar 400 egg 250 butter 200 walnut 450 cocoa 40 yeast 45 salt 7
Cozonac cu mac (poppy seed sweet bread)|cozonac mac poppy|v|Slice,70|0.88|flour 1000 milk 420 sugar 420 egg 230 butter 200 poppy 400 yeast 45 salt 7
Cozonac cu rahat (Turkish delight sweet bread)|cozonac rahat turkish delight|v|Slice,70|0.88|flour 1000 milk 380 sugar 250 egg 230 butter 190 delight 500 yeast 45 salt 7
Pasca (Easter cheese bread)|pasca easter cheese|v|Slice,100|0.88|flour 500 milk 200 sugar 280 egg 250 butter 120 curd 800 cream 100 raisin 100 yeast 25 salt 4
Gogosi (Romanian doughnuts)|gogosi doughnuts|v|One gogoasa,70|0.95|flour 500 milk 250 egg 100 sugar 60 butter 50 yeast 25 oil 100 salt 3
Placinta cu branza (cheese pie)|placinta branza cheese pie|v|Slice,150|0.88|puff 500 feta 350 curd 250 egg 100 salt 0
Placinta dulce cu branza (sweet cheese pie)|placinta branza dulce sweet cheese raisin pie|v|Slice,150|0.88|filo 350 curd 700 sugar 150 egg 150 raisin 60 oil 60 semolina 40 salt 1
Placinta cu mere (apple pie, Romanian)|placinta mere apple pie|v|Slice,130|0.82|flour 450 butter 200 egg 60 sugar 200 apple 1100 salt 2
Placinta cu dovleac (pumpkin pie)|placinta dovleac pumpkin pie|v|Slice,130|0.78|filo 400 pumpkin 1000 sugar 150 oil 80 salt 1
Placinta cu cartofi (potato pie)|placinta cartofi potato pie|v|Slice,150|0.85|flour 500 water 280 potato 700 onion 120 oil 110 salt 9
Langos cu branza (fried flatbread with cheese)|langos fried bread cheese|v|One langos,200|0.92|flour 500 milk 300 yeast 20 oil 130 feta 220 cream 100 salt 4
Placinte poale-n brau|poale in brau cheese pastry moldova|v|One,100|0.88|flour 600 milk 250 egg 120 butter 80 sugar 120 curd 600 yeast 25 salt 4
Clatite cu gem (pancakes with jam)|clatite gem pancake crepe jam|v|2 pancakes,140|0.88|flour 250 milk 600 egg 150 oil 35 sugar 20 jam 300 salt 2
Clatite cu branza (pancakes with sweet cheese)|clatite branza pancake cheese|v|2 pancakes,180|0.9|flour 250 milk 600 egg 200 oil 35 curd 500 sugar 100 cream 100 salt 2
Clatite cu ciocolata (chocolate pancakes)|clatite ciocolata pancake finetti nutella|v|2 pancakes,140|0.88|flour 250 milk 600 egg 150 oil 35 sugar 20 choc 250 salt 2
Orez cu lapte (Romanian rice pudding)|orez lapte rice pudding|v|Bowl,250|0.85|rice 200 milk 1300 sugar 110 salt 1
Gris cu lapte (semolina pudding)|gris lapte semolina pudding|v|Bowl,250|0.92|semolina 100 milk 1000 sugar 80 salt 1
Mucenici moldovenesti|mucenici martyrs honey walnut|v|One mucenic,90|0.9|flour 500 milk 220 egg 100 butter 70 sugar 60 honey 220 walnut 150 yeast 25 salt 3
Mucenici muntenesti (in syrup)|mucenici soup walnut syrup|vg|Bowl,300|0.95|flour 300 water 1500 sugar 220 walnut 180 salt 1
Coliva|coliva wheat walnut|vg|Portion,100|1|cooked 700 sugar 220 walnut 250 biscuit 80
Salam de biscuiti (biscuit salami)|salam biscuiti chocolate biscuit log|v|2 slices,60|1|biscuit 500 butter 200 milk 150 sugar 150 cocoa 40 delight 150 walnut 80
Cornulete cu gem (jam crescents)|cornulete gem rahat crescents|v|2 pieces,40|0.88|flour 500 butter 200 cream 100 jam 280 sugar 60 egg 50
Amandina|amandina chocolate cake|v|One cake,90|1|flour 160 egg 300 sugar 420 cocoa 60 butter 260 choc 100 water 200
Savarina|savarina cream syrup cake|v|One cake,130|1|flour 300 egg 200 sugar 420 butter 60 whip 400 water 450 jam 60 yeast 15
Ecler (Romanian eclair)|ecler eclair|v|One ecler,80|0.92|flour 150 butter 170 egg 350 milk 500 sugar 200 choc 100 water 200
Chec (Romanian marble loaf)|chec loaf cake marble|v|Slice,60|0.9|flour 350 egg 300 sugar 300 oil 170 milk 120 cocoa 25 salt 1
Prajitura cu visine (sour cherry cake)|prajitura visine cherry cake|v|Slice,90|0.88|flour 350 egg 300 sugar 280 oil 170 milk 100 cherry 450 salt 1
Tort Diplomat|tort diplomat fruit cream cake||Slice,130|1|whip 700 milk 400 egg 250 sugar 260 biscuit 250 cherry 250 plum 200
Alba ca Zapada (lemon cream layers)|alba zapada snow white cake|v|Slice,80|0.92|flour 500 butter 130 egg 100 sugar 330 milk 800 butter 220
Cremes (Romanian custard slice)|cremes cremsnit custard slice|v|Slice,120|0.95|puff 350 milk 900 egg 250 sugar 230 flour 90 butter 60
Covrigi (Romanian pretzels)|covrigi pretzel covrig|vg|One covrig,90|0.86|flour 1000 water 520 sugar 30 oil 40 yeast 25 salt 18
Pate de post cu ciuperci|pate post mushroom spread vegan|vg|Tablespoon,20|0.9|mush 400 oil 100 walnut 100 onion 100 salt 6
Turta dulce (gingerbread)|turta dulce gingerbread|v|2 biscuits,40|0.88|flour 500 honey 250 sugar 120 egg 100 butter 80
Dulceata de visine (sour cherry preserve)|dulceata cherry jam preserve|vg|Tablespoon,20|0.75|cherry 1000 sugar 1000
Socata (elderflower drink)|socata elderflower soc|vg|Glass,250|1|water 1000 sugar 80
Shaorma cu de toate (chicken shaorma)|shaorma shawarma kebab chicken fries|| Regular,450|1|tortilla 100 chicken 180 potato 90 oil 14 cabbage 60 gherkin 30 tomato 40 mayo 35 salt 2
Salata de cartofi (Romanian potato salad)|salata cartofi potato|vg|Portion,200|1|potato 1000 onion 150 oil 80 salt 8
Cartofi prajiti (homemade chips, Romanian)|cartofi prajiti fries chips|vg|Portion,200|0.6|potato 1000 oil 65 salt 5
Cartofi taranesti (country potatoes)|cartofi taranesti potatoes onion bacon|| Portion,250|0.82|potato 1000 onion 200 bacon 150 oil 45 salt 7
Pui la ceaun with mujdei|pui ceaun fried chicken garlic|| Portion,250|0.72|chickskin 1000 oil 40 garlic 30 salt 9
Branza de burduf|burduf cheese sheep|v|Portion,40|1|cascaval 550 feta 430 salt 12
Urda (soft whey cheese)|urda ricotta whey cheese|v|Portion,60|1|curd 550 cream 280 softch 170
"""
# Homemade and restaurant favourites from elsewhere
WORLD = """
Chicken fajita, homemade|fajitas wrap|| One fajita,190|0.9|tortilla 65 chicken 70 pepper 35 onion 30 oil 5 cream 12 cheddar 8 salt 0.5
Beef taco, homemade|tacos|| One taco,110|0.88|mincebeef 55 tortilla 35 lettuce 12 tomato 14 cheddar 10 salt 0.4
Beef burrito, homemade|burritos|| One burrito,330|0.95|tortilla 90 mincebeef 80 ricecook 70 beans 45 cheddar 20 tomato 25 cream 15 salt 1
Bean burrito, homemade|burritos vegetarian|v|One burrito,330|0.97|tortilla 90 beans 110 ricecook 70 cheddar 22 tomato 30 cream 15 salt 1
Cheese quesadilla|quesadillas|v|One,150|0.95|tortilla 100 cheddar 60 salt 0
Chicken quesadilla|quesadillas|| One,200|0.93|tortilla 100 cheddar 45 chicken 65 salt 0.3
Nachos with cheese and salsa|loaded nachos guacamole|v|Portion,250|1|cheddar 60 tomato 70 cream 25 oil 22 polenta 80 salt 1.5
Chicken Caesar salad, homemade|caesar salad|| Bowl,320|0.96|chicken 120 lettuce 120 bread 30 parm 15 mayo 32 oil 6 salt 0.6
Falafel wrap|falafel pitta|vg|One wrap,260|0.96|tortilla 75 chickpea 95 oil 14 tahini 10 lettuce 25 tomato 40 salt 1
Shakshuka|eggs in tomato sauce|v|Portion,330|0.85|egg 120 tomato 200 pepper 60 onion 40 oil 10 salt 1.2
Pad thai with prawns|pad thai noodles|f|Portion,400|0.95|nood 200 prawn 80 egg 50 oil 16 peanut 15 sugar 12 soy 15 onion 20 cabbage 30
Pad thai with chicken|pad thai noodles|| Portion,400|0.95|nood 200 chicken 90 egg 50 oil 16 peanut 15 sugar 12 soy 15 onion 20 cabbage 30
Pad thai with tofu|pad thai noodles vegetarian|v|Portion,400|0.95|nood 200 tofu 90 egg 50 oil 15 peanut 15 sugar 12 soy 15 onion 20 cabbage 30
Chicken stir fry with noodles|stir-fry chow mein|| Portion,380|0.92|nood 170 chicken 110 pepper 50 carrot 30 cabbage 40 oil 12 soy 18
Vegetable stir fry with noodles|stir-fry chow mein vegetarian|vg|Portion,360|0.9|nood 180 pepper 70 carrot 50 cabbage 70 mush 40 oil 12 soy 18
Egg fried rice, homemade|egg fried rice|v|Portion,300|0.95|ricecook 230 egg 50 peas 25 oil 11 soy 8
Salmon poke bowl|poke rice bowl|f|Bowl,420|1|ricecook 200 salmon 100 avocado 40 cuc 40 carrot 25 soy 12 mayo 8
Salmon teriyaki with rice|teriyaki|f|Portion,380|0.95|ricecook 200 salmon 130 sugar 10 soy 20 oil 5 gbeans 40
Chicken teriyaki with rice|teriyaki|| Portion,380|0.93|ricecook 200 chicken 140 sugar 10 soy 20 oil 8 gbeans 40
Chicken shawarma wrap|shawarma kebab wrap|| One wrap,300|0.92|tortilla 85 chicken 140 oil 9 yog 25 lettuce 25 tomato 35 salt 1.4
Beef stroganoff with rice|stroganoff|| Portion,400|0.88|beeflean 130 mush 80 cream 50 onion 40 butter 8 ricecook 180 salt 1.6
Chicken alfredo pasta|alfredo fettuccine|| Portion,400|0.95|cooked 210 chicken 100 whip 55 parm 18 butter 10 milk 30 salt 1.4
Spaghetti carbonara, homemade|carbonara pasta|| Portion,350|0.95|cooked 240 bacon 50 egg 50 parm 20 oil 3 salt 0.5
Pasta with pesto|pesto pasta basil|| Portion,300|1|cooked 250 oliveoil 18 parm 14 walnut 10 spinach 10 salt 1
Pasta with tomato sauce|pasta pomodoro arrabbiata marinara napoli|vg|Portion,350|0.95|cooked 230 tomato 120 oliveoil 9 onion 20 puree 8 salt 1.4
Creamy mushroom pasta|mushroom pasta tagliatelle||Portion,350|0.92|cooked 220 mush 100 cream 50 butter 8 garlic 3 parm 8 salt 1.2
Tuna pasta bake|tuna pasta bake sweetcorn|f|Portion,380|0.95|cooked 180 tuna 70 corn 40 milk 70 flour 6 butter 6 cheddar 28 salt 1
Mushroom risotto|risotto||Portion,350|0.92|ricecook 230 mush 70 butter 12 parm 14 onion 20 oliveoil 5 water 30 salt 1.6
Halloumi salad|halloumi grilled salad|v|Bowl,300|1|lettuce 90 tomato 70 cuc 50 oliveoil 10 halloumi 75
Greek salad with feta|horiatiki greek salad feta|v|Bowl,300|1|tomato 110 cuc 90 pepper 30 feta 45 olive 20 oliveoil 12 onion 10
Caprese salad|mozzarella tomato basil|v|Plate,250|1|mozz 100 tomato 140 oliveoil 10 salt 0.5
Avocado on toast|avocado toast|vg|One slice,120|0.98|bread 45 avocado 75 oil 2 salt 0.4
Avocado toast with poached egg|avocado toast egg|v|One slice,175|0.98|bread 45 avocado 75 egg 55 salt 0.5
Eggs Benedict|eggs benedict hollandaise ham|| 2 halves,280|0.98|egg 110 bread 70 pork 50 butter 32 yolk 16 salt 1.6
Eggs Florentine|eggs florentine spinach hollandaise|v|2 halves,280|0.98|egg 110 bread 70 spinach 55 butter 32 yolk 16 salt 1.4
Overnight oats with yogurt and berries|overnight oats bircher|v|Bowl,300|1|oats 50 milk 120 yog 70 cherry 50 honey 10
Smoothie bowl, berry and banana|acai bowl smoothie|v|Bowl,350|1|yog 100 cherry 120 banana 90 oats 25 honey 10
Protein pancakes|protein pancake banana oat|v|3 pancakes,180|0.9|egg 100 banana 70 oats 30 oil 3
French toast|french toast eggy bread|v|2 slices,150|0.93|bread 80 egg 50 milk 25 butter 6 sugar 3
American pancakes with syrup|pancake stack syrup|v|3 pancakes,200|0.92|flour 70 milk 65 egg 25 butter 12 sugar 40 salt 0.6
Belgian waffle with cream|waffle|v|One waffle,150|0.93|flour 55 milk 45 egg 22 butter 20 sugar 14 whip 20 salt 0.4
Moules mariniere|mussels white wine cream|f|Bowl,350|0.9|mussel 210 cream 45 butter 10 onion 40 water 60 salt 1
Prawn linguine|prawn pasta chilli garlic|f|Portion,350|0.93|cooked 230 prawn 90 oliveoil 12 tomato 40 garlic 4 salt 1.2
Thai green curry with chicken|thai green curry coconut|| Portion,350|0.9|chicken 120 coconut 130 gbeans 45 aub 40 oil 8 sugar 4 soy 6 water 40 salt 1
Thai green curry with rice, chicken|thai green curry rice|| Portion,500|0.95|chicken 110 coconut 120 gbeans 40 aub 40 oil 8 sugar 4 ricecook 200 salt 1.4
Vegetable Thai curry with tofu|thai curry tofu vegan|vg|Portion,350|0.92|tofu 90 coconut 130 gbeans 45 aub 40 pepper 40 oil 6 sugar 4 soy 8 salt 0.8
Chickpea curry (chana masala), homemade|chana masala chickpea curry|vg|Portion,300|0.88|chickpea 190 tomato 90 onion 50 oil 13 garlic 4 salt 1.8
Butter chicken with rice|murgh makhani butter chicken|| Portion,480|0.95|chicken 130 cream 45 butter 12 tomato 70 onion 30 ricecook 210 salt 2
Paneer curry|paneer tikka masala butter|v|Portion,300|0.9|paneer 100 tomato 110 onion 50 cream 35 oil 10 spinach 30 salt 1.7
Lentil soup|red lentil soup|vg|Bowl,350|0.95|lentil 160 carrot 50 onion 40 oil 6 tomato 40 water 80 salt 1.5
Chicken noodle soup|noodle soup|| Bowl,400|0.96|chicken 60 nood 70 carrot 35 onion 25 water 220 salt 2
Jacket potato with beans and cheese|baked potato beans cheese|v|One,400|0.9|potato 300 bbeans 100 cheddar 35 salt 0
Jacket potato with tuna mayo|baked potato tuna|f|One,370|0.9|potato 300 tuna 65 mayo 22 corn 20
Mac and cheese, homemade|mac n cheese macaroni|v|Portion,350|0.95|cooked 200 milk 90 cheddar 50 flour 8 butter 10 salt 0.6
Pulled pork bun|pulled pork bbq burger|| One bun,230|0.88|pork 140 bread 70 sugar 10 puree 12 cabbage 20 mayo 8 salt 1.4
Beef burger with cheese, homemade|cheeseburger burger|| One burger,230|0.86|mincebeef 130 bread 65 cheddar 22 tomato 20 lettuce 10 mayo 8 salt 1
American pancakes, plain|american pancakes fluffy|v|2 pancakes,80|0.9|flour 100 milk 100 egg 40 butter 12 sugar 15 salt 0.8
Tiramisu, homemade|tiramisu mascarpone|v|Portion,130|1|mascar 55 egg 25 sugar 16 biscuit 22 water 14 cocoa 2
"""
EXTRA_ING = {'halloumi': '12-496', 'oats': '11-788', 'banana': '14-318', 'mussel': (74,12,2.5,0,1.8,.4,0,.7), 'paneer': (321,18.9,1.2,1.2,26.9,17,0,.05), 'bbeans': '13-532'}
# Everyday foods = the middle value of real UK products whose name matches: name|other words|veg|serving|match|must not match
TYPICAL = r"""
Onion rings, battered|onion ring pub takeaway|v|6 rings,100|batter\w* onion ring|x{9}
Onion rings, breaded|onion ring crumb|v|6 rings,100|bread(ed|crumb).*onion ring|crisp|snack
Onion ring crisps (corn snack)|onion ring crisps|v|Bag,25|onion rings? ?(snacks?|crisps?|flavou?r)?$|batter|bread|frozen|beer|oven
Mozzarella sticks|cheese sticks breaded|v|4 sticks,100|mozzarella (stick|dipper)|string
Halloumi fries|halloumi fries fried cheese|v|Portion,120|halloumi (fries|stick)|x{9}
Chicken nuggets|nugget|| 6 nuggets,100|chicken nugget|vegan|plant|quorn|veggie|meat.free|vegetarian
Chicken goujons, breaded|goujon tenders strips|| 3 goujons,100|chicken (goujon|tender|dipper)|vegan|plant|quorn|veggie|salt.*pepper raw
Southern fried chicken|southern fried|| Portion,150|southern fried chicken|wrap|vegan|quorn|sandwich|mix|plant|pasta
Chicken Kiev|kyiv garlic|| One,130|chicken k[iy][ey]v|vegan|quorn|plant
Buffalo or BBQ chicken wings|wings hot bbq|| 6 wings,180|chicken wings|vegan|sauce|quorn
Vegetarian nuggets|veggie vegan nugget quorn|v|6 nuggets,100|(vegan|veggie|quorn|plant|meat.free|vegetarian).*nugget|x{9}
Vegetarian sausages|veggie vegan sausage quorn|v|2 sausages,100|(vegan|veggie|quorn|plant|meat.free|vegetarian).*sausages?\b|roll|casserole|pasta|sandwich|mix
Vegetarian burger|veggie vegan burger plant|v|One burger,110|(vegan|veggie|quorn|plant|meat.free|vegetable|vegetarian|bean) .*(burger|quarter pounder)s?\b|bun|sauce|mix|cheese|relish
Vegetable spring rolls|spring roll|v|2 rolls,80|vegetable spring roll|x{9}
Duck spring rolls|spring roll duck|| 2 rolls,80|duck spring roll|x{9}
Vegetable samosa|samosas|v|One samosa,50|(veg\w*|punjabi) samosa|x{9}
Onion bhaji|bhajis pakora|v|2 bhajis,60|onion bhaji|sandwich|wrap|burger
Prawn crackers|prawn cracker|f|Handful,20|prawn cracker|x{9}
Prawn toast|sesame prawn toast|f|3 pieces,60|prawn toast|x{9}
Vegetable gyoza|dumplings potsticker|v|5 gyoza,100|veg\w* gyoza|soup|noodle
Chicken gyoza|dumplings potsticker|| 5 gyoza,100|chicken.* gyoza|soup|noodle
Hash browns|hash brown|v|2 hash browns,90|hash brown|x{9}
Potato waffles|waffle|v|2 waffles,110|potato waffle|x{9}
Sweet potato fries|fries|vg|Portion,130|sweet potato (fries|chips)|crisp
French fries, oven baked|chips fries skinny|vg|Portion,130|(french|skinny|crispy) (fries|chips)|crisp|snack|sweet potato|halloumi|seasoning|ready salted
Potato wedges|wedges|vg|Portion,150|potato wedges|sweet
Curly fries|curly fries|vg|Portion,130|curly fries|x{9}
Garlic bread baguette|garlic bread|v|Half baguette,85|garlic (bread|baguette)|chees|dough|crouton|chicken|crisp|pizza|snack
Cheesy garlic bread|garlic bread cheese|v|2 slices,85|(chees\w*.*garlic (bread|baguette)|garlic bread.*chees)|crisp|pasta
Pizza, margherita|cheese tomato pizza|v|Half a 10 inch pizza,170|margherita|vegan|sauce|pasta
Pizza, pepperoni|pepperoni pizza|| Half a 10 inch pizza,170|(pepperoni.*pizza|pizza.*pepperoni)|vegan|pocket|roll
Gnocchi|gnocchi potato|vg|Portion,250|gnocchi|sauce|bake|pesto|tomato|cheese|chicken|spinach|nduja|stuffed|soup|cream
Fresh ravioli, spinach and ricotta|ravioli tortellini tortelloni|v|Portion,250|(spinach (&|and)? ?ricotta (ravioli|tortellon|tortellin)|ricotta.*spinach.*(tortell|ravioli))|x{9}
Falafel|falafels|vg|4 falafels,80|falafel|wrap|mix|salad|houmous|hummus|bowl|sandwich
Hummus|houmous|vg|2 tablespoons,50|(houmous|hummus)|chip|pepper|falafel|reduced|light|wrap|beetroot|snack|sandwich|bread|salad
Guacamole|avocado dip|v|2 tablespoons,50|guacamole|chip|mix|season|reduced|wrap
Tzatziki|tzatziki yogurt cucumber dip|v|2 tablespoons,50|tzatziki|chip|crisp|wrap
Salsa dip|tomato salsa|vg|2 tablespoons,50|salsa( dip)?$|verde|chip|chicken
Sour cream and chive dip|sour cream dip|v|2 tablespoons,50|sour cream.*chive.*dip|crisp
Coleslaw|slaw|v|Portion,80|coleslaw|sandwich|reduced|light|chicken|mix
Sausage roll|pork sausage roll|| One,100|sausage rolls?\b|vegan|quorn|veggie|vegetarian|meat.free|plant|cheese|chorizo
Vegetarian sausage roll|vegan sausage roll|v|One,100|(vegan|quorn|veggie|vegetarian|meat.free|plant).*sausage roll|x{9}
Pork pie|pork pie|| One small pie,140|pork pie|egg
Scotch egg|scotch eggs|| One,115|scotch egg|vegan|veg|mini
Cornish pasty, shop-bought|pasty cornish|| One,220|cornish past|x{9}
Cheese and onion pasty|pasty bake slice|v|One,160|cheese (&|and) onion (pasty|pasties|slice|bake)|crisp
Fish fingers|fish finger|f|4 fingers,112|fish finger|vegan|quorn|sandwich|plant
Battered fish fillet|battered cod haddock|f|One fillet,130|batter\w*.*(cod|haddock|fish) fillet|x{9}
Calamari, fried|calamari squid rings|f|Portion,120|calamari|x{9}
Fish cakes|fishcake|f|2 cakes,150|fish ?cakes?|vegan
Protein bar|protein bar whey||One bar,60|protein bar|plant|vegan|granola|nut bar
Vegan protein bar|plant protein bar|vg|One bar,55|(vegan|plant).*protein bar|x{9}
Protein powder, whey|whey protein shake powder|v|One scoop,30|whey protein|bar|drink|crisp|clear|milk|yog|ready
Protein powder, vegan|plant protein powder pea soy|vg|One scoop,30|(vegan|plant|pea|soya?).*protein (powder|isolate|blend)|x{9}
Protein yogurt|high protein yogurt|v|Pot,200|(high )?protein yog|x{9}
Skyr, plain|skyr icelandic|v|Portion,150|(skyr.*(natural|plain)|(natural|plain).*skyr|^skyr$)|vanilla|berry
Kefir, plain|kefir natural|v|Glass,200|kefir|strawberr|vanilla|mango|raspberr|blueberr|cherr|water|cheese|passion|peach|honey
Cereal bar|granola bar|v|One bar,35|(cereal|granola|muesli) bar|protein|cereal bars? x
Flapjack|oat bar|v|One,60|flapjack|protein|x{9}
Chocolate brownie|brownies|v|One,60|brownie|protein|ice cream|mix|yog|flavou?r|spread
Chocolate chip cookie|cookies|v|One cookie,40|choc\w* chip cookies?|dough|ice cream|protein|mix|cereal|gluten|bar|milk
Cinnamon roll|cinnamon bun swirl|v|One,90|cinnamon (roll|bun|swirl)|cereal|bagel|protein|porridge
Croissant, all butter|croissants|v|One,55|all butter croissant|chocolate|almond|x{9}
Pain au chocolat|chocolate croissant|v|One,60|pain au choc|x{9}
Almond croissant|croissant|v|One,90|almond croissant|x{9}
Doughnut, glazed ring|donut|v|One,55|(glazed|ring) (ring )?dou?g?h?nuts?|x{9}
Doughnut, jam|donut jam|v|One,75|jam (ball )?dou?g?h?nut|x{9}
Doughnut, custard|donut custard|v|One,80|custard (filled )?dou?g?h?nut|x{9}
Blueberry muffin|muffins|v|One,85|blueberry muffin|x{9}
Chocolate muffin|muffins|v|One,85|choc\w*( chip| chunk)? muffin|protein
Cheesecake|cheesecake slice vanilla strawberry||Slice,110|cheesecake|ice cream|yog|bar|flavou?r|biscuit|protein|mix
Banoffee pie|banoffee|v|Slice,100|banoffee pie|yog|ice
Apple crumble|crumble|v|Portion,150|apple.*crumble|yog|x{9}
Sticky toffee pudding|sticky toffee|v|Portion,110|sticky toffee pud|ice cream|yog|protein|porridge|latte|flavou?r
Profiteroles|profiterole cream|v|4 profiteroles,90|profiterole|x{9}
Churros|churros|v|3 churros,75|churros|flavou?r|x{9}
Baklava|baklava|v|One piece,35|baklava|x{9}
Mochi ice cream|mochi|v|One,35|mochi|x{9}
Belgian waffles|waffle|v|One,50|belgian.*waffle|potato|x{9}
Pancakes, American style|american pancakes|v|2 pancakes,80|american.*pancake|mix
Bagel, plain|bagels|vg|One,85|plain bagel|x{9}
Brioche bun|brioche burger bun roll|v|One,50|brioche (burger )?(bun|roll)|chocolate|chip|hot dog
Burger bun|burger buns|v|One,55|burger buns?|brioche|x{9}
Tortilla wrap, white|wraps tortilla|vg|One wrap,62|(plain|white|soft)?.*tortilla wraps?$|whole|corn|chip|gluten
Naan bread, plain|naan|v|One naan,130|plain naan|x{9}
Garlic and coriander naan|naan garlic|v|One naan,130|garlic (&|and) coriander naan|x{9}
Pitta bread, white|pitta pita|vg|One,60|white pitta|x{9}
Focaccia|focaccia|vg|Portion,80|focaccia|sandwich|x{9}
Ciabatta|ciabatta|vg|One roll,90|ciabatta( rolls?)?$|x{9}
Sourdough bread|sourdough|vg|Slice,45|sourdough( bread| loaf)?$|x{9}
Crackers, cream|cream crackers|vg|3 crackers,24|cream crackers?|x{9}
Rice cakes, chocolate|rice cakes|v|One,18|choc\w* rice cakes?|x{9}
Tortilla chips|nachos doritos corn chips|vg|Handful,30|(lightly salted|salted|plain|original) tortilla (chips|triangles)|x{9}
Popcorn, sweet and salty|popcorn|vg|Bag,30|sweet (&|and|n) sal\w+ popcorn|x{9}
Pretzels, salted|pretzel|vg|Handful,30|salted pretzel|choc|caramel|x{9}
Trail mix|fruit and nut mix|v|Handful,30|trail mix|x{9}
Beef jerky|biltong jerky|| Bag,30|beef jerky|biltong|x{9}
Kimchi|kimchi fermented cabbage|vg|Portion,50|kimchi|noodle|rice|mayo|sauce|gyoza|x{9}
Sushi box, mixed|sushi selection nigiri maki|f|Box,200|sushi|vegan|veg|ginger|rice$|mat|vinegar|wrap|kit
Sushi, vegetable box|vegetarian sushi avocado maki|v|Box,180|(veg\w*|avocado).*sushi|x{9}
Bao buns, plain|bao steamed bun|vg|2 buns,60|^bao buns?$|x{9}
Paneer|paneer cheese|v|Portion,60|paneer$|x{9}
Burrata|burrata|v|One ball,125|burrata|pizza|ravioli|x{9}
Goats' cheese|goat cheese|v|Portion,30|goat\S* cheese$|x{9}
Chorizo|chorizo sausage|| Portion,40|chorizo( ring| slices| sausage)?$|x{9}
Salami, Milano|salami milano|| 5 slices,30|(milano salami|salami milano)|x{9}
Prosciutto|parma ham|| 3 slices,45|(prosciutto|parma ham)|pizza|cotto|x{9}
Pesto, green|pesto basil|| Tablespoon,20|(green|basil) pesto|chicken|pasta|vegan|reduced|x{9}
Oat milk, barista|oat milk barista|vg|Glass,200|(oat.*barista|barista.*oat)|x{9}
Hazelnut chocolate spread|nutella chocolate spread|v|Tablespoon,15|hazelnut (choc\w* )?spread|x{9}
Biscoff spread|biscoff lotus speculoos caramelised biscuit|vg|Tablespoon,15|biscoff.*spread|x{9}
Ice lolly, fruit|lolly ice pop|vg|One,70|(fruit|orange|strawberry).*lol(ly|lies)|x{9}
Mince pie|christmas mince pies||One,60|mince pies?$|x{9}
Yorkshire pudding|yorkshires|v|One,20|yorkshire pudding|filled|wrap|giant|x{9}
Stuffing, sage and onion|stuffing|v|Portion,60|sage (&|and) onion stuffing$|x{9}
Pigs in blankets|pigs in blankets|| 3 pieces,60|pigs in blankets|crisp|flavou?r|x{9}
Bubble tea, milk|boba bubble tea|v|Large cup,500|bubble tea|x{9}
Iced coffee, ready to drink|iced latte can|v|Can,250|(iced|caff[eè]) latte|x{9}
Kombucha|kombucha fermented tea|vg|Bottle,330|kombucha|x{9}
Energy drink, sugar free|energy drink zero|vg|Can,250|energy drink.*(sugar ?free|zero|no sugar)|x{9}
"""
