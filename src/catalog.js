// Catalogo dei cibi: serve per l'aggiunta rapida, per scegliere l'icona giusta
// e per stimare la scadenza quando non la scrivi.
// Riga: [chiave, nome, icona, categoria, posto (F frigo, Z freezer, D dispensa),
//        giorni di durata tipica, unità, parole chiave extra separate da |, ruolo a cena (opzionale)]

export const CATEGORIES = [
  { id: 'verdura', name: 'Verdura', icon: '1f966', role: 'veg' },
  { id: 'frutta', name: 'Frutta', icon: '1f34e', role: 'frutta' },
  { id: 'carne', name: 'Carne e salumi', icon: '1f969', role: 'prot' },
  { id: 'pesce', name: 'Pesce', icon: '1f41f', role: 'prot' },
  { id: 'latticini', name: 'Latte, uova e formaggi', icon: '1f9c0', role: 'extra' },
  { id: 'pane', name: 'Pane, pasta e cereali', icon: '1f35e', role: 'carb' },
  { id: 'dispensa', name: 'Scatolame e condimenti', icon: '1f96b', role: 'cond' },
  { id: 'dolci', name: 'Dolci e snack', icon: '1f36a', role: 'extra' },
  { id: 'bevande', name: 'Bevande', icon: 'acqua', role: 'bev' },
  { id: 'pronti', name: 'Piatti pronti e avanzi', icon: 'avanzi', role: 'pronto' },
  { id: 'casa', name: 'Casa e pulizia', icon: 'detersivo', role: 'casa' },
  { id: 'animali', name: 'Animali', icon: 'cane', role: 'casa' },
];

export const LOCATIONS = [
  { id: 'frigo', name: 'Frigo', icon: '1f9ca', short: 'F' },
  { id: 'freezer', name: 'Freezer', icon: '2744', short: 'Z' },
  { id: 'dispensa', name: 'Dispensa', icon: '1f9fa', short: 'D' },
  { id: 'spezie', name: 'Spezie', icon: 'spezie', short: 'S' },
  { id: 'casa', name: 'Casa', icon: 'detersivo', short: 'C' },
];

// le cose di casa (detersivi, carta...) non si mangiano: fuori da pasti, ricette, valori e scadenze
// prodotti per il cane (cibo, igiene, accessori): non sono cibo per persone
export const isPet = (item) => item?.cat === 'animali' || BY_KEY[item?.food]?.cat === 'animali';
// "non è cibo per te": prodotti per la casa e per gli animali (esclusi da menu, ricette, valori nutrizionali)
export const isCasa = (item) => item?.loc === 'casa' || item?.cat === 'casa' || BY_KEY[item?.food]?.cat === 'casa' || isPet(item);

// per condire: spezie, erbe, sale, oli, aceti, salse e dadi (si usano a poco a poco, non sono un cibo da mangiare)
const CONDIMENTI = new Set('olio oliosesamo aceto sale pepe erbesecche spezie erbe dado brodo pesto sugo maionese ketchup senape soia salsaasia miso wasabi mirin dashi gochujang peperoncino odori'.split(' '));
export const isCondimento = (item) => {
  if (!item || isCasa(item)) return false;
  if (item.loc === 'spezie') return true;
  const k = item.food && item.food !== 'altro' ? item.food : matchFood(item.name || '')?.key;
  return CONDIMENTI.has(k);
};
// le tre parti della dispensa
export const sectionOf = (item) => (isPet(item) ? 'animali' : isCasa(item) ? 'casa' : isCondimento(item) ? 'condire' : 'cibo');
export const SECTIONS = [
  { id: 'cibo', name: 'Da mangiare', icon: '1f37d', places: ['frigo', 'freezer', 'dispensa'] },
  { id: 'condire', name: 'Per condire', icon: 'spezie', places: ['frigo', 'dispensa', 'spezie'] },
  { id: 'casa', name: 'Casa', icon: 'detersivo', places: [] },
  { id: 'animali', name: 'Cane', icon: 'cane', places: [], optional: true },
];

export const UNITS = ['pz', 'conf', 'g', 'kg', 'ml', 'l'];

const ROWS = [
  // --- Verdura ---
  ['pomodoro', 'Pomodori', '1f345', 'verdura', 'F', 7, 'pz', 'pomodorini|ciliegini|datterini|pachino'],
  ['insalata', 'Insalata', '1f96c', 'verdura', 'F', 5, 'conf', 'lattuga|iceberg|valeriana|songino|misticanza|cavolo|verza|bietole|cicoria'],
  ['spinaci', 'Spinaci', '1f96c', 'verdura', 'F', 4, 'g', 'spinacino'],
  ['rucola', 'Rucola', '1f33f', 'verdura', 'F', 4, 'g', 'rughetta'],
  ['carota', 'Carote', '1f955', 'verdura', 'F', 21, 'pz', ''],
  ['patata', 'Patate', '1f954', 'verdura', 'D', 30, 'g', '', 'carb'],
  ['patatadolce', 'Patate dolci', '1f360', 'verdura', 'D', 21, 'pz', 'patata dolce|patate americane|batata', 'carb'],
  ['cipolla', 'Cipolle', '1f9c5', 'verdura', 'D', 30, 'pz', 'cipollotto|scalogno'],
  ['aglio', 'Aglio', '1f9c4', 'verdura', 'D', 60, 'pz', '', 'cond'],
  ['zucchina', 'Zucchine', 'zucchina', 'verdura', 'F', 7, 'pz', 'zucchini'],
  ['melanzana', 'Melanzane', '1f346', 'verdura', 'F', 7, 'pz', ''],
  ['peperone', 'Peperoni', '1fad1', 'verdura', 'F', 8, 'pz', ''],
  ['peperoncino', 'Peperoncino', '1f336', 'verdura', 'F', 14, 'pz', 'gochugaru|peperoncino coreano|peperoncino di sichuan', 'cond'],
  ['cetriolo', 'Cetrioli', '1f952', 'verdura', 'F', 7, 'pz', 'cetriolini'],
  ['broccoli', 'Broccoli', '1f966', 'verdura', 'F', 5, 'pz', 'broccolo|broccoletti'],
  ['friarielli', 'Friarielli', 'friarielli', 'verdura', 'F', 4, 'g', 'cime di rapa|broccoli di rapa|rapini'],
  ['cavolfiore', 'Cavolfiore', 'cavolfiore', 'verdura', 'F', 7, 'pz', 'cavolfiori'],
  ['finocchio', 'Finocchi', 'finocchio', 'verdura', 'F', 7, 'pz', ''],
  ['funghi', 'Funghi', '1f344-200d-1f7eb', 'verdura', 'F', 5, 'g', 'fungo|champignon|porcini|shiitake|enoki|orecchie di giuda|funghi neri|funghi cinesi|pleurotus|maitake|shimeji'],
  ['mais', 'Mais', '1f33d', 'verdura', 'D', 365, 'conf', 'pannocchia|pannocchie'],
  ['avocado', 'Avocado', '1f951', 'verdura', 'F', 5, 'pz', ''],
  ['odori', 'Odori misti', 'odori', 'verdura', 'F', 7, 'conf', 'odori|odori misti|odori per brodo|odori per soffritto|mazzetto di odori|mazzetto odori|misto per soffritto|soffritto fresco|sedano carota cipolla', 'cond'],
  ['topinambur', 'Topinambur', 'topinambur', 'verdura', 'F', 14, 'g', 'topinambur|topinambour|topinambur freschi|carciofo di gerusalemme|tartufo di canna|patata del canada'],
  ['sedano', 'Sedano', 'sedano', 'verdura', 'F', 10, 'pz', ''],
  ['porro', 'Porri', 'porro', 'verdura', 'F', 10, 'pz', ''],
  ['asparagi', 'Asparagi', 'asparagi', 'verdura', 'F', 4, 'conf', 'asparago'],
  ['carciofo', 'Carciofi', 'carciofo', 'verdura', 'F', 6, 'pz', ''],
  ['radicchio', 'Radicchio', 'radicchio', 'verdura', 'F', 7, 'pz', 'cavolo rosso|cavolo viola'],
  ['fagiolini', 'Fagiolini', 'fagiolini', 'verdura', 'F', 5, 'g', 'fagiolino|taccole'],
  ['piselli', 'Piselli', '1fadb', 'verdura', 'Z', 180, 'conf', 'pisello|pisellini'],
  ['zucca', 'Zucca', '1f383', 'verdura', 'D', 30, 'pz', ''],
  ['barbabietola', 'Barbabietole', '1fadc', 'verdura', 'F', 10, 'conf', 'rapa|rape|ravanelli|ravanello'],
  ['zenzero', 'Zenzero', '1fada', 'verdura', 'F', 21, 'pz', '', 'cond'],
  ['erbe', 'Erbe aromatiche', '1f33f', 'verdura', 'F', 7, 'conf', 'basilico|prezzemolo|rosmarino|salvia|menta|erba cipollina|timo', 'cond'],
  ['olive', 'Olive', '1fad2', 'verdura', 'F', 30, 'g', 'oliva', 'extra'],
  ['verduresurgelate', 'Verdure surgelate', 'surgelati', 'verdura', 'Z', 365, 'conf', 'surgelato|surgelati|surgelate|contorno surgelato'],
  // --- Frutta ---
  ['mela', 'Mele', '1f34e', 'frutta', 'F', 21, 'pz', 'mele'],
  ['melaverde', 'Mele verdi', '1f34f', 'frutta', 'F', 21, 'pz', 'mela verde|granny'],
  ['pera', 'Pere', '1f350', 'frutta', 'F', 10, 'pz', 'pere'],
  ['banana', 'Banane', '1f34c', 'frutta', 'D', 5, 'pz', 'banane'],
  ['arancia', 'Arance', '1f34a', 'frutta', 'F', 14, 'pz', 'arance|arancia rossa|tarocco|navel'],
  ['mandarino', 'Mandarini', 'mandarino', 'frutta', 'F', 10, 'pz', 'mandarini|mandarino|clementine|clementina|clementini|mandaranci|mandarancio|tardivo|satsuma'],
  ['limone', 'Limoni', '1f34b', 'frutta', 'F', 21, 'pz', 'lime'],
  ['fragola', 'Fragole', '1f353', 'frutta', 'F', 3, 'g', 'fragole|lamponi|lampone'],
  ['ciliegia', 'Ciliegie', '1f352', 'frutta', 'F', 5, 'g', 'ciliegie|amarene'],
  ['uva', 'Uva', '1f347', 'frutta', 'F', 7, 'g', ''],
  ['pesca', 'Pesche', '1f351', 'frutta', 'F', 5, 'pz', 'pesche|albicocca|albicocche|nettarina|nettarine|percoche'],
  ['prugna', 'Prugne', 'prugna', 'frutta', 'F', 7, 'pz', 'prugne|susina|susine'],
  ['fico', 'Fichi', 'fico', 'frutta', 'F', 3, 'pz', 'fichi'],
  ['kiwi', 'Kiwi', '1f95d', 'frutta', 'F', 14, 'pz', ''],
  ['melograno', 'Melograno', 'melograno', 'frutta', 'F', 21, 'pz', 'melagrana|melagrane|melograni|chicchi di melograno|grani di melograno'],
  ['kaki', 'Kaki', 'kaki', 'frutta', 'F', 7, 'pz', 'cachi|caco|kako|loto|diospiro|sharon'],
  ['ananas', 'Ananas', '1f34d', 'frutta', 'F', 5, 'pz', ''],
  ['mango', 'Mango', '1f96d', 'frutta', 'F', 5, 'pz', 'papaya'],
  ['melone', 'Melone', '1f348', 'frutta', 'F', 5, 'pz', 'meloni'],
  ['anguria', 'Anguria', '1f349', 'frutta', 'F', 5, 'pz', 'cocomero'],
  ['mirtilli', 'Mirtilli', '1fad0', 'frutta', 'F', 5, 'g', 'mirtillo|more|frutti di bosco'],
  ['cocco', 'Cocco', '1f965', 'frutta', 'D', 14, 'pz', ''],
  ['noci', 'Noci', 'noce', 'frutta', 'D', 180, 'g', 'noce|nocciole|nocciola|frutta secca|pistacchi|anacardi', 'extra'],
  ['mandorle', 'Mandorle', 'mandorla', 'frutta', 'D', 180, 'g', 'mandorla|pinoli', 'extra'],
  ['arachidi', 'Arachidi', '1f95c', 'frutta', 'D', 180, 'g', 'noccioline|burro di arachidi', 'extra'],
  ['castagne', 'Castagne', '1f330', 'frutta', 'D', 14, 'g', 'castagna|marroni', 'extra'],
  // --- Carne e salumi ---
  ['petto', 'Petto di pollo', 'petto', 'carne', 'F', 2, 'g', 'pollo|fesa|fettine di pollo|straccetti'],
  ['cosce', 'Cosce di pollo', '1f357', 'carne', 'F', 2, 'g', 'coscia|cosce|fusi|sovracosce'],
  ['alette', 'Alette di pollo', 'alette', 'carne', 'F', 2, 'g', 'ali di pollo|alette|ali'],
  ['pollointero', 'Pollo intero', '1f414', 'carne', 'F', 2, 'pz', 'pollo arrosto|galletto|gallina'],
  ['bistecca', 'Bistecca', '1f969', 'carne', 'F', 3, 'g', 'manzo|vitello|fettine|scaloppine|tagliata|filetto|carne|arrosto|spezzatino|roast beef'],
  ['macinato', 'Macinato', 'macinato', 'carne', 'F', 2, 'g', 'carne macinata|trita|tritata|polpette|ragu fresco'],
  ['hamburger', 'Hamburger', '1f354', 'carne', 'F', 2, 'pz', 'burger|svizzere|svizzera'],
  ['salsiccia', 'Salsiccia', '1f32d', 'carne', 'F', 3, 'g', 'salsicce|salamella|luganega|hot dog'],
  ['wurstel', 'Wurstel', 'wurstel', 'carne', 'F', 30, 'conf', 'wuerstel|wrustel|wüstel'],
  ['pancetta', 'Pancetta', '1f953', 'carne', 'F', 14, 'g', 'bacon|guanciale|speck|lardo'],
  ['prosciutto', 'Prosciutto', 'prosciutto', 'carne', 'F', 5, 'g', 'prosciutto cotto|prosciutto crudo|affettato|affettati|mortadella|bresaola|fesa di tacchino|coppa'],
  ['salame', 'Salame', 'salame', 'carne', 'F', 30, 'pz', 'salami|salamino|soppressata|nduja|cacciatorino'],
  ['maiale', 'Maiale', '1f416', 'carne', 'F', 3, 'g', 'lonza|braciole|braciola|arista|costine|puntine|suino'],
  ['tacchino', 'Tacchino', '1f983', 'carne', 'F', 2, 'g', ''],
  ['cotoletta', 'Cotolette', 'cotoletta', 'carne', 'F', 3, 'conf', 'cotoletta|cordon bleu|impanato|nuggets|crocchette di pollo'],
  ['zampone', 'Zampone e cotechino', 'zampone', 'carne', 'D', 180, 'pz', 'zampone|cotechino|zampone precotto|cotechino precotto|cappello del prete'],
  ['ossa', 'Ossa', 'ossa', 'carne', 'F', 3, 'g', 'ossa|ossi|osso|ossa per brodo|ossa di manzo|ossa di vitello|ossa di maiale|midollo|osso di prosciutto|osso di maiale|carcassa di pollo|carcasse'],
  ['costata', 'Carne con osso', '1f356', 'carne', 'F', 3, 'pz', 'costata|fiorentina|stinco|ossobuco'],
  ['agnello', 'Agnello', '1f411', 'carne', 'F', 3, 'g', 'abbacchio|pecora'],
  ['coniglio', 'Coniglio', '1f407', 'carne', 'F', 2, 'g', ''],
  ['spiedini', 'Spiedini', '1f362', 'carne', 'F', 2, 'conf', 'spiedino|arrosticini'],
  ['kebab', 'Kebab', '1f959', 'carne', 'F', 2, 'pz', 'gyros'],
  // --- Pesce ---
  ['pesce', 'Pesce', '1f41f', 'pesce', 'F', 2, 'g', 'pesci|orata|branzino|spigola|merluzzo|nasello|platessa|sogliola|trota|pesce spada|filetti di pesce|sgombro fresco'],
  ['salmone', 'Salmone', 'salmone', 'pesce', 'F', 2, 'g', 'salmone affumicato|trancio'],
  ['tonno', 'Tonno in scatola', 'tonno', 'pesce', 'D', 730, 'conf', 'tonno|scatolette di tonno|sgombro|sardine|acciughe|alici'],
  ['gamberi', 'Gamberi', '1f990', 'pesce', 'F', 2, 'g', 'gambero|gamberetti|mazzancolle|scampi'],
  ['calamari', 'Calamari', '1f991', 'pesce', 'F', 2, 'g', 'calamaro|seppie|seppia|totani'],
  ['polpo', 'Polpo', '1f419', 'pesce', 'F', 2, 'g', 'polipo|moscardini'],
  ['cozze', 'Cozze e vongole', 'cozze', 'pesce', 'F', 1, 'g', 'cozza|vongole|vongola|frutti di mare'],
  ['granchio', 'Granchio e surimi', '1f980', 'pesce', 'F', 3, 'g', 'surimi|polpa di granchio'],
  ['bastoncini', 'Bastoncini di pesce', 'bastoncini', 'pesce', 'Z', 180, 'conf', 'bastoncini|findus|pesce impanato'],
  ['sushi', 'Sushi', '1f363', 'pesce', 'F', 1, 'conf', 'sashimi|poke'],
  ['pescefritto', 'Frittura di pesce', '1f364', 'pesce', 'Z', 120, 'conf', 'frittura|tempura|gamberi fritti'],
  ['aragosta', 'Aragosta', '1f99e', 'pesce', 'F', 1, 'pz', 'astice'],
  ['ostriche', 'Ostriche', '1f9aa', 'pesce', 'F', 1, 'pz', 'ostrica|capesante'],
  // --- Latte, uova e formaggi ---
  ['latte', 'Latte', 'latte', 'latticini', 'F', 6, 'l', 'latte fresco|latte intero|latte parzialmente scremato|latte uht'],
  ['lattevegetale', 'Latte vegetale', 'lattevegetale', 'latticini', 'D', 180, 'l', 'latte di soia|latte di avena|latte di mandorla|latte di riso|bevanda vegetale'],
  ['yogurt', 'Yogurt', 'yogurt', 'latticini', 'F', 14, 'pz', 'yoghurt|kefir|skyr|yogurt greco'],
  ['uova', 'Uova', '1f95a', 'latticini', 'F', 21, 'pz', 'uovo|uova|tuorlo|tuorli|albume|albumi|rosso d uovo|rossi d uovo', 'prot'],
  ['formaggio', 'Formaggio', '1f9c0', 'latticini', 'F', 21, 'g', 'formaggi|emmental|fontina|asiago|provola|scamorza|pecorino|gorgonzola|brie|sottilette|feta|caciotta|taleggio', 'prot'],
  ['parmigiano', 'Parmigiano', '1f9c0', 'latticini', 'F', 60, 'g', 'grana|grana padano|parmigiano reggiano|grattugiato', 'cond'],
  ['mozzarella', 'Mozzarella', 'mozzarella', 'latticini', 'F', 5, 'pz', 'mozzarelle|burrata|bufala|fiordilatte|bocconcini', 'prot'],
  ['ricotta', 'Ricotta e formaggi freschi', 'ricotta', 'latticini', 'F', 5, 'g', 'ricotta|stracchino|crescenza|robiola|philadelphia|formaggio spalmabile|mascarpone|fiocchi di latte', 'prot'],
  ['burro', 'Burro', '1f9c8', 'latticini', 'F', 45, 'pz', 'margarina', 'cond'],
  ['panna', 'Panna', 'panna', 'latticini', 'F', 14, 'conf', 'panna da cucina|panna fresca|besciamella', 'cond'],
  ['tofu', 'Tofu', 'tofu', 'latticini', 'F', 7, 'conf', 'tempeh|seitan|tofu setoso|yuba', 'prot'],
  ['budino', 'Budino', '1f36e', 'dolci', 'F', 14, 'pz', 'budini|panna cotta|creme caramel|dessert'],
  // --- Pane, pasta e cereali ---
  ['pasta', 'Pasta', 'pasta', 'pane', 'D', 730, 'g', 'penne|fusilli|rigatoni|farfalle|maccheroni|orecchiette|paccheri|mezze maniche|pastina|ditalini'],
  ['spaghetti', 'Spaghetti', '1f35d', 'pane', 'D', 730, 'g', 'linguine|bucatini|tagliatelle|fettuccine|pasta lunga|vermicelli'],
  ['riso', 'Riso', 'riso', 'pane', 'D', 730, 'g', 'risotto|basmati|carnaroli|arborio|farro|orzo|quinoa|couscous|cous cous|bulgur'],
  ['pane', 'Pane', '1f35e', 'pane', 'D', 3, 'pz', 'pagnotta|panini|panino|pancarre|pan carre|pane in cassetta|pan bauletto|rosette'],
  ['baguette', 'Baguette', '1f956', 'pane', 'D', 2, 'pz', 'filone|ciabatta|sfilatino'],
  ['piadina', 'Piadine', '1fad3', 'pane', 'F', 30, 'conf', 'piadina|tortillas|tortilla|wrap|pita|pane arabo|focaccia'],
  ['pizzoccheri', 'Pizzoccheri', 'pizzoccheri', 'pane', 'D', 365, 'g', 'pizzoccheri|pizzocchero|pizzoccheri della valtellina|pasta di grano saraceno|tagliatelle di grano saraceno'],
  ['gnocchi', 'Gnocchi', 'gnocchi', 'pane', 'F', 20, 'g', 'gnocco|chicche'],
  ['ravioli', 'Pasta ripiena', 'ravioli', 'pane', 'F', 15, 'g', 'ravioli|tortellini|tortelloni|cappelletti|agnolotti|pasta fresca|lasagne sfoglia'],
  ['pizza', 'Pizza', '1f355', 'pronti', 'F', 2, 'pz', 'pizze|pizzetta|margherita'],
  ['cracker', 'Cracker', 'cracker', 'pane', 'D', 180, 'conf', 'crackers|fette biscottate|taralli|schiacciatine|pangrattato'],
  ['grissini', 'Grissini', 'grissini', 'pane', 'D', 120, 'conf', 'grissino'],
  ['gallette', 'Gallette', 'gallette', 'pane', 'D', 180, 'conf', 'galletta|gallette di riso|gallette di mais'],
  ['farina', 'Farina', 'farina', 'dispensa', 'D', 365, 'g', 'semola|amido|maizena|fecola|polenta'],
  ['cereali', 'Cereali', 'cereali', 'pane', 'D', 180, 'g', 'corn flakes|muesli|granola|fiocchi d avena|avena|porridge', 'extra'],
  ['noodles', 'Noodles', '1f35c', 'pane', 'D', 365, 'conf', 'ramen|noodle|udon|soba|spaghetti di riso|ramyeon|ramyun|spaghetti di soia|vermicelli di riso|tagliatelle di riso|noodles di riso|glass noodles|dangmyeon|harusame|shirataki|somen'],
  ['croissant', 'Cornetti', '1f950', 'dolci', 'D', 4, 'pz', 'cornetto|brioche|croissants|saccottino'],
  ['sandwich', 'Tramezzini', '1f96a', 'pronti', 'F', 2, 'pz', 'tramezzino|sandwich|toast|panino imbottito'],
  ['pancake', 'Pancake', '1f95e', 'dolci', 'F', 3, 'conf', 'pancakes|crepes|crepe|waffle'],
  // --- Scatolame e condimenti ---
  ['passata', 'Passata di pomodoro', 'passata', 'dispensa', 'D', 365, 'pz', 'passata|polpa di pomodoro|salsa di pomodoro|concentrato'],
  ['pelati', 'Pelati e scatolame', '1f96b', 'dispensa', 'D', 730, 'conf', 'pelati|scatoletta|scatolette|lattina di|in scatola'],
  ['legumi', 'Legumi', '1fad8', 'dispensa', 'D', 730, 'g', 'fagioli|lenticchie|borlotti|cannellini|fave', 'prot'],
  ['ceci', 'Ceci', 'ceci', 'dispensa', 'D', 730, 'g', 'cece|ceci secchi|ceci lessati'],
  ['olio', 'Olio', 'olio', 'dispensa', 'D', 540, 'l', 'olio evo|olio extravergine|olio di oliva|olio di semi'],
  ['aceto', 'Aceto', 'aceto', 'dispensa', 'D', 730, 'pz', 'aceto balsamico|glassa'],
  ['sale', 'Sale', '1f9c2', 'dispensa', 'D', 3650, 'conf', 'sale grosso|sale fino'],
  ['pepe', 'Pepe', 'pepe', 'dispensa', 'S', 730, 'pz', ''],
  ['zucchero', 'Zucchero', 'zucchero', 'dispensa', 'D', 1095, 'g', 'zucchero di canna|dolcificante'],
  ['erbesecche', 'Erbe secche', 'erbesecche', 'dispensa', 'S', 365, 'conf', 'erbe secche|origano secco|timo secco|rosmarino secco|basilico secco|prezzemolo secco|salvia secca|maggiorana secca|erbe di provenza|erbe provenzali|foglie di alloro|alloro|mix di erbe|aromi secchi', 'cond'],
  ['spezie', 'Spezie', 'spezie', 'dispensa', 'S', 365, 'pz', 'origano|paprika|curry|curcuma|cannella|noce moscata|cumino|anice|anice stellato|zafferano|chiodi di garofano|vaniglia|bacca di vaniglia|cardamomo|ginepro|bacche di ginepro|macis|pimento|sumac|garam masala|cinque spezie|semi di cumino|carvi|pepe di sichuan|shichimi|togarashi|cinque spezie cinesi'],
  ['dado', 'Dado e lievito', 'dado', 'dispensa', 'D', 365, 'conf', 'dado|dadi|lievito|bicarbonato'],
  ['brodo', 'Brodo pronto', 'brodo', 'dispensa', 'D', 365, 'l', 'brodo|brodo di carne|brodo di manzo|brodo di pollo|brodo vegetale|brodo di pesce'],
  ['pesto', 'Pesto', 'pesto', 'dispensa', 'F', 30, 'pz', 'pesto alla genovese'],
  ['sugo', 'Sugo pronto', '1fad9', 'dispensa', 'D', 365, 'pz', 'sugo|sughi|ragu|sottoli|sottaceti|giardiniera|carciofini|capperi'],
  ['maionese', 'Maionese', 'maionese', 'dispensa', 'F', 90, 'pz', 'mayo|salsa tonnata|salsa yogurt|kewpie|maionese giapponese'],
  ['ketchup', 'Ketchup', 'ketchup', 'dispensa', 'F', 180, 'pz', 'salsa barbecue|bbq|salsa piccante|tabasco'],
  ['senape', 'Senape', 'senape', 'dispensa', 'F', 180, 'pz', ''],
  ['soia', 'Salsa di soia', 'soia', 'dispensa', 'D', 730, 'pz', 'salsa di soia|teriyaki|worcester|tamari|shoyu|salsa di soia scura|salsa di soia chiara'],
  ['miele', 'Miele', '1f36f', 'dispensa', 'D', 730, 'pz', 'sciroppo d acero'],
  ['marmellata', 'Marmellata', 'marmellata', 'dispensa', 'D', 365, 'pz', 'confettura|composta'],
  ['cremanocciola', 'Crema spalmabile', 'cremanocciola', 'dolci', 'D', 180, 'pz', 'nutella|crema di nocciole|crema al cioccolato|crema pistacchio'],
  ['caffe', 'Caffè', 'moka', 'bevande', 'D', 365, 'g', 'caffe macinato|capsule|cialde|orzo solubile'],
  ['te', 'Tè e tisane', '1f375', 'bevande', 'D', 730, 'conf', 'the|tè|tisana|tisane|camomilla|infuso'],
  // --- Asia: Giappone, Cina, Corea ---
  ['miso', 'Miso', 'miso', 'dispensa', 'F', 365, 'pz', 'pasta di miso|shiro miso|aka miso|miso bianco|miso rosso', 'cond'],
  ['nori', 'Alga nori', 'nori', 'dispensa', 'D', 365, 'conf', 'alga nori|alghe nori|fogli di alga|fogli di nori|alga gim|gim'],
  ['alghe', 'Alghe', 'alghe', 'dispensa', 'D', 365, 'conf', 'alga|kombu|wakame|hijiki|alga kombu|alga wakame|agar agar|agar', 'cond'],
  ['wasabi', 'Wasabi', 'wasabi', 'dispensa', 'F', 180, 'pz', 'pasta di wasabi|rafano giapponese', 'cond'],
  ['mirin', 'Mirin e sakè', 'mirin', 'dispensa', 'D', 365, 'pz', 'sake|sakè|vino di riso|vino shaoxing|shaoxing|vino cinese|soju|makgeolli', 'cond'],
  ['panko', 'Panko', 'panko', 'pane', 'D', 180, 'g', 'pangrattato giapponese', 'cond'],
  ['dashi', 'Dashi e bonito', 'dashi', 'dispensa', 'D', 365, 'conf', 'hondashi|brodo dashi|katsuobushi|bonito|fiocchi di bonito|bonito essiccato', 'cond'],
  ['edamame', 'Edamame', 'edamame', 'verdura', 'Z', 365, 'g', 'fagioli di soia|soia edamame', 'prot'],
  ['matcha', 'Matcha', 'matcha', 'bevande', 'D', 365, 'g', 'te matcha|tè matcha|matcha in polvere'],
  ['onigiri', 'Onigiri', '1f359', 'pronti', 'F', 1, 'pz', 'polpette di riso giapponesi'],
  ['mochi', 'Mochi', '1f361', 'dolci', 'F', 3, 'pz', 'daifuku|dango|mochi gelato'],
  ['kamaboko', 'Kamaboko', '1f365', 'pesce', 'F', 7, 'conf', 'naruto|narutomaki|eomuk|odeng|tortino di pesce'],
  ['ravioliasia', 'Ravioli cinesi', '1f95f', 'pronti', 'Z', 180, 'conf', 'gyoza|jiaozi|dumpling|dumplings|wonton|dim sum|ravioli al vapore|ravioli giapponesi|mandu|baozi|bao|xiaolongbao|shumai|siu mai'],
  ['involtini', 'Involtini primavera', 'involtini', 'pronti', 'Z', 180, 'conf', 'involtino primavera|involtini cinesi|involtini vietnamiti'],
  ['salsaasia', 'Salse asiatiche', 'salsaasia', 'dispensa', 'F', 365, 'pz', 'salsa di ostriche|salsa hoisin|hoisin|salsa di fagioli neri|doubanjiang|salsa xo|salsa char siu|olio al peperoncino|chili crisp|lao gan ma|salsa di pesce|nam pla|salsa ponzu|ponzu|salsa tonkatsu|salsa okonomiyaki|salsa sriracha', 'cond'],
  ['oliosesamo', 'Olio di sesamo', 'oliosesamo', 'dispensa', 'D', 365, 'pz', 'olio di sesamo tostato', 'cond'],
  ['semi', 'Semi oleosi', 'sesamo', 'dispensa', 'D', 365, 'g', 'semi di zucca|semi di girasole|semi di chia|semi di lino|semi di canapa|semi misti|mix di semi|chia|lino', 'cond'],
  ['sesamo', 'Semi di sesamo', 'sesamo', 'dispensa', 'D', 365, 'g', 'sesamo|semi di sesamo|sesamo nero|sesamo tostato|gomasio|furikake|tahina|tahin', 'cond'],
  ['germogli', 'Germogli di soia', 'germogli', 'verdura', 'F', 3, 'g', 'germogli|germogli di fagioli mung|fagioli mung'],
  ['pakchoi', 'Pak choi', 'pakchoi', 'verdura', 'F', 5, 'pz', 'bok choy|pak choy|cavolo cinese|cavolo napa|napa'],
  ['bambu', 'Germogli di bambù', 'bambu', 'verdura', 'D', 365, 'conf', 'bambu|bambù|germogli di bambu|germogli di bambù'],
  ['cartadiriso', 'Carta di riso', 'cartadiriso', 'pane', 'D', 365, 'conf', 'fogli di riso|sfoglie di riso|pasta per wonton|pasta per gyoza|dischi per gyoza|sfoglie per ravioli cinesi'],
  ['kimchi', 'Kimchi', 'kimchi', 'verdura', 'F', 90, 'pz', 'kimchee|kimchi di cavolo', 'cond'],
  ['gochujang', 'Gochujang', 'gochujang', 'dispensa', 'F', 365, 'pz', 'pasta di peperoncino coreana|doenjang|ssamjang|pasta di soia coreana', 'cond'],
  ['tteok', 'Tteok', 'tteok', 'pane', 'F', 7, 'g', 'tteokbokki|topokki|gnocchi di riso|gnocchetti di riso coreani'],
  // --- Dolci e snack ---
  ['biscotti', 'Biscotti', '1f36a', 'dolci', 'D', 120, 'g', 'biscotto|frollini|cookies|wafer|savoiardi'],
  ['cioccolato', 'Cioccolato', '1f36b', 'dolci', 'D', 180, 'pz', 'cioccolata|tavoletta|cioccolatini|barretta|barrette|cacao'],
  ['merendine', 'Merendine', 'merendina', 'dolci', 'D', 60, 'conf', 'merendina|kinder|plumcake|snack dolce'],
  ['patatine', 'Patatine', 'chips', 'dolci', 'D', 90, 'conf', 'chips|patatine in busta|nachos|salatini|snack salato'],
  ['patatinefritte', 'Patatine fritte', '1f35f', 'verdura', 'Z', 365, 'conf', 'patate fritte|patatine surgelate|crocchette di patate', 'carb'],
  ['popcorn', 'Popcorn', '1f37f', 'dolci', 'D', 180, 'conf', 'pop corn'],
  ['gelato', 'Gelato', '1f368', 'dolci', 'Z', 365, 'conf', 'gelati|vaschetta di gelato|sorbetto'],
  ['ghiaccioli', 'Ghiaccioli', '1f367', 'dolci', 'Z', 365, 'conf', 'ghiacciolo|granita|coni gelato|cono'],
  ['torta', 'Torta', '1f370', 'dolci', 'F', 4, 'pz', 'torte|tiramisu|cheesecake|dolce'],
  ['crostata', 'Crostata', '1f967', 'dolci', 'D', 7, 'pz', 'crostatine|ciambellone'],
  ['ciambella', 'Ciambelle', '1f369', 'dolci', 'D', 3, 'pz', 'donut|bomboloni|krapfen'],
  ['muffin', 'Muffin', '1f9c1', 'dolci', 'D', 5, 'pz', 'cupcake|tortine'],
  ['caramelle', 'Caramelle', '1f36c', 'dolci', 'D', 365, 'conf', 'caramella|gomme|liquirizia|gommose'],
  // --- Bevande ---
  ['acqua', 'Acqua', 'acqua', 'bevande', 'D', 365, 'pz', 'acqua frizzante|acqua naturale'],
  ['succo', 'Succo di frutta', '1f9c3', 'bevande', 'D', 180, 'pz', 'succo|succhi|spremuta|estathe|te freddo'],
  ['bibita', 'Bibite', 'lattina', 'bevande', 'D', 270, 'pz', 'coca cola|cocacola|coca|fanta|sprite|aranciata|gassosa|chinotto|energy drink|lattina|lattine'],
  ['birra', 'Birra', '1f37a', 'bevande', 'F', 180, 'pz', 'birre'],
  ['vino', 'Vino', '1f377', 'bevande', 'D', 730, 'pz', 'vino rosso|vino bianco|rosato'],
  ['spumante', 'Spumante', '1f37e', 'bevande', 'D', 730, 'pz', 'prosecco|champagne|bollicine'],
  ['liquore', 'Liquori', 'liquore', 'bevande', 'D', 3650, 'pz', 'amaro|grappa|whisky|rum|gin|vodka|limoncello|aperol|campari'],
  // --- Piatti pronti e avanzi ---
  ['avanzi', 'Avanzi', 'avanzi', 'pronti', 'F', 3, 'pz', 'avanzo|avanzato|contenitore|schiscetta'],
  ['zuppa', 'Zuppa', '1f372', 'pronti', 'F', 3, 'conf', 'minestrone|vellutata|minestra|passato di verdure|stufato'],
  ['insalatapronta', 'Insalata pronta', '1f957', 'pronti', 'F', 3, 'conf', 'insalatona|insalata di riso|insalata di pollo|poke bowl'],
  ['piattopronto', 'Piatto pronto', '1f371', 'pronti', 'F', 3, 'pz', 'piatti pronti|pronto da scaldare|gastronomia|lasagne|cannelloni|parmigiana'],
  ['asporto', "Cibo d'asporto", '1f961', 'pronti', 'F', 2, 'pz', 'asporto|take away|takeaway|cinese'],
  ['hummus', 'Hummus e salse', '1f963', 'pronti', 'F', 7, 'conf', 'hummus|guacamole|tzatziki'],
  ['falafel', 'Falafel e burger veg', '1f9c6', 'pronti', 'F', 5, 'conf', 'falafel|burger vegetale|polpette veg'],
  ['pizzasurgelata', 'Pizza surgelata', '1f355', 'pronti', 'Z', 180, 'pz', 'pizza surgelata'],
  // --- Casa e pulizia (non si mangiano) ---
  // ---- per il cane ----
  ['crocchette', 'Crocchette', 'crocchette', 'animali', 'D', 365, 'kg', 'crocchette|crocchette cane|crocchette per cani|croccantini|cibo secco cane|cibo cane|cibo per cani|cibo per cane|royal canin|purina|pro plan|purina one|monge|almo nature|farmina|acana|orijen|eukanuba|trainer natural|hill s science'],
  ['umidocane', 'Cibo umido per cane', 'umidocane', 'animali', 'D', 730, 'pz', 'umido cane|umido per cani|cibo umido cane|scatolette cane|scatoletta cane|scatolette per cani|lattina cane|vaschetta cane|vaschette cane|bocconcini cane|pate cane|bustine cane|cesar|scatolette cesar|vaschette cesar|pedigree|chappi'],
  ['snackcane', 'Snack per cane', 'snackcane', 'animali', 'D', 365, 'conf', 'snack cane|snack per cani|biscotti cane|biscotti per cani|premietti|premi cane|premi per cani|treats cane|stick cane'],
  ['masticabile', 'Masticabili e dentali', 'masticabile', 'animali', 'D', 365, 'conf', 'dentastix|masticabili|masticabile|osso da masticare|ossa da masticare|osso pressato|bastoncini dentali|snack dentale|stick dentali|nervetti|orecchie di maiale|tendini essiccati'],
  ['shampoocane', 'Shampoo per cane', 'shampoocane', 'animali', 'C', 0, 'pz', 'shampoo cane|shampoo per cani|shampoo per cane|balsamo cane|shampoo secco cane|schiuma lavaggio cane'],
  ['antiparassitario', 'Antiparassitari e medicine', 'antiparassitario', 'animali', 'C', 0, 'conf', 'antiparassitario|antiparassitari|antipulci|antizecche|pipetta antiparassitaria|pipette|frontline|advantix|seresto|bravecto|nexgard|simparica|scalibor|vermifugo|drontal|milbemax|medicine cane'],
  ['sacchettiigienici', 'Sacchetti igienici', 'sacchettiigienici', 'animali', 'C', 0, 'conf', 'sacchetti igienici|sacchetti per cani|sacchetti cane|sacchettini cane|sacchetti cacca|rotoli sacchetti cane|porta sacchetti|bustine igieniche'],
  ['ciotola', 'Ciotole', 'ciotola', 'animali', 'C', 0, 'pz', 'ciotola|ciotole|ciotola cane|ciotole cane|fontanella cane|dispenser acqua cane'],
  ['guinzaglio', 'Guinzaglio e pettorina', 'guinzaglio', 'animali', 'C', 0, 'pz', 'guinzaglio|guinzagli|guinzaglio estensibile|flexi|pettorina|pettorine|lunghina'],
  ['collare', 'Collare e medaglietta', 'collare', 'animali', 'C', 0, 'pz', 'collare|collari|collare cane|medaglietta|museruola'],
  ['giococane', 'Giochi per cane', 'pallina', 'animali', 'C', 0, 'pz', 'gioco cane|giochi cane|giochi per cani|pallina cane|palline cane|pallina da tennis|kong|corda da tirare|peluche cane|frisbee cane'],
  ['spazzolacane', 'Spazzola e toelettatura', 'spazzolacane', 'animali', 'C', 0, 'pz', 'spazzola cane|spazzola per cani|cardatore|furminator|pettine cane|tagliaunghie cane|tronchesino cane|forbici toelettatura'],
  ['salviettecane', 'Salviette per cane', 'salviettecane', 'animali', 'C', 0, 'conf', 'salviette cane|salviette per cani|salviette detergenti cane|salviette zampe|salviette per animali'],
  ['traversine', 'Traversine', 'traversine', 'animali', 'C', 0, 'conf', 'traversine|traversine cane|tappetini assorbenti|tappetino igienico|pannolini cane'],
  ['cuccia', 'Cuccia e coperte', 'cane', 'animali', 'C', 0, 'pz', 'cuccia|cuccia cane|cuscino cane|copertina cane|coperta cane|trasportino|kennel'],
  ['detersivolavatrice', 'Detersivo lavatrice', 'detersivo', 'casa', 'C', 0, 'conf', 'detersivo lavatrice|detersivo bucato|detersivo per lavatrice|capsule lavatrice|pods lavatrice|lavatrice|bucato|dash|dixan|omino bianco|chanteclair lavatrice'],
  ['ammorbidente', 'Ammorbidente', 'ammorbidente', 'casa', 'C', 0, 'conf', 'ammorbidente|profumatore bucato|perle profumate|coccolino|lenor|vernel'],
  ['smacchiatore', 'Smacchiatore', 'smacchiatore', 'casa', 'C', 0, 'pz', 'smacchiatore|vanish|smacchia|pretrattante|sbiancante bucato|acchiappacolore|acchiappa colore'],
  ['pastiglielavastoviglie', 'Pastiglie lavastoviglie', 'lavastoviglie', 'casa', 'C', 0, 'conf', 'pastiglie lavastoviglie|tabs lavastoviglie|capsule lavastoviglie|detersivo lavastoviglie|gel lavastoviglie|lavastoviglie|finish|pulisci lavastoviglie|pulisci lavatrice'],
  ['brillantante', 'Brillantante', 'brillantante', 'casa', 'C', 0, 'pz', 'brillantante|brillantante lavastoviglie|rinse aid'],
  ['salelavastoviglie', 'Sale lavastoviglie', 'salelavastoviglie', 'casa', 'C', 0, 'conf', 'sale lavastoviglie|sale per lavastoviglie|sale rigenerante'],
  ['detersivopiatti', 'Detersivo piatti', 'detpiatti', 'casa', 'C', 0, 'pz', 'detersivo piatti|detersivo per piatti|piatti a mano|svelto|nelsen|fairy'],
  ['spugne', 'Spugne e panni', 'spugna', 'casa', 'C', 0, 'pz', 'spugna|spugne|spugnette|paglietta|pagliette|panno spugna|panni spugna|panno microfibra|panni microfibra|panni|strofinacci|swiffer|panni swiffer|piumino'],
  ['guanti', 'Guanti', 'guanti', 'casa', 'C', 0, 'conf', 'guanti|guanti in gomma|guanti monouso|guanti lattice|guanti nitrile'],
  ['cartaforno', 'Carta forno', 'cartaforno', 'casa', 'C', 0, 'pz', 'carta forno|carta da forno|fogli carta forno'],
  ['alluminio', 'Alluminio', 'alluminio', 'casa', 'C', 0, 'pz', 'carta alluminio|alluminio|carta stagnola|stagnola|vaschette alluminio|teglie alluminio'],
  ['pellicola', 'Pellicola', 'pellicola', 'casa', 'C', 0, 'pz', 'pellicola|pellicola trasparente|pellicola alimentare|domopak|cuki pellicola'],
  ['sacchi', 'Sacchi spazzatura', 'sacchetti', 'casa', 'C', 0, 'conf', 'sacchi spazzatura|sacchetti spazzatura|busta spazzatura|buste spazzatura|busta della spazzatura|buste della spazzatura|buste immondizia|sacco spazzatura|sacco immondizia|sacchi rifiuti|buste rifiuti|sacchi immondizia|sacchetti immondizia|sacchi umido|sacchetti umido|sacchi neri|sacchi differenziata|sacchetti'],
  ['sacchigelo', 'Sacchetti gelo', 'sacchigelo', 'casa', 'C', 0, 'conf', 'sacchetti gelo|sacchetti freezer|buste freezer|sacchetti congelatore|buste gelo|sacchetti zip|buste zip|sacchetti alimentari'],
  ['cartaigienica', 'Carta igienica', 'cartaigienica', 'casa', 'C', 0, 'conf', 'carta igienica|rotoli carta igienica|carta wc'],
  ['cartacucina', 'Carta cucina', 'cartacucina', 'casa', 'C', 0, 'conf', 'carta cucina|scottex|asciugatutto|rotoloni|rotolone|carta assorbente'],
  ['tovaglioli', 'Tovaglioli', 'tovaglioli', 'casa', 'C', 0, 'conf', 'tovaglioli|tovaglioli di carta|tovaglie di carta|tovaglia di carta'],
  ['fazzoletti', 'Fazzoletti', 'fazzoletti', 'casa', 'C', 0, 'conf', 'fazzoletti|fazzoletti di carta|fazzoletti tempo|kleenex|veline'],
  ['candeggina', 'Candeggina', 'candeggina', 'casa', 'C', 0, 'pz', 'candeggina|varechina|ace|amuchina|igienizzante|disinfettante|napisan'],
  ['sgrassatore', 'Sgrassatore e multiuso', 'spray', 'casa', 'C', 0, 'pz', 'sgrassatore|multiuso|detergente multiuso|chanteclair|cif|lysoform|detergente|pulizia|spray cucina'],
  ['anticalcare', 'Anticalcare', 'anticalcare', 'casa', 'C', 0, 'pz', 'anticalcare|viakal|disincrostante|antimuffa|detergente bagno|pulitore bagno'],
  ['vetri', 'Detergente vetri', 'vetri', 'casa', 'C', 0, 'pz', 'spray vetri|vetri|detergente vetri|glassex|vetril'],
  ['pavimenti', 'Detergente pavimenti', 'pavimenti', 'casa', 'C', 0, 'pz', 'detergente pavimenti|pavimenti|mastro lindo|lava pavimenti|lavapavimenti|cera pavimenti|parquet'],
  ['wc', 'Detergente WC', 'wc', 'casa', 'C', 0, 'pz', 'wc net|anatra wc|detergente wc|pulisci wc|tavoletta wc|tavolette wc|gel wc|bref wc|harpic|wc'],
  ['sapone', 'Sapone mani', 'sapone', 'casa', 'C', 0, 'pz', 'sapone|sapone mani|saponetta|sapone liquido|bagnoschiuma|docciaschiuma|gel doccia'],
  ['shampoo', 'Shampoo e balsamo', 'shampoo', 'casa', 'C', 0, 'pz', 'shampoo|balsamo capelli|balsamo per capelli|maschera capelli'],
  ['dentifricio', 'Dentifricio e spazzolini', 'dentifricio', 'casa', 'C', 0, 'pz', 'dentifricio|spazzolino|spazzolini|collutorio|filo interdentale|testine spazzolino'],
  ['deodorante', 'Deodorante', 'deodorante', 'casa', 'C', 0, 'pz', 'deodorante|deo|antitraspirante'],
  ['profumatore', 'Profumatore ambiente', 'profumatore', 'casa', 'C', 0, 'pz', 'profumatore ambiente|deodorante ambiente|deodorante per ambienti|diffusore|glade|ambipur|candela profumata|incenso'],
  ['insetticida', 'Insetticida', 'insetticida', 'casa', 'C', 0, 'pz', 'insetticida|antizanzare|zampironi|piastrine zanzare|vape|raid|baygon|trappole formiche'],
  ['pile', 'Pile', 'pile', 'casa', 'C', 0, 'conf', 'pile|batterie|pila|batteria|pile stilo|pile ministilo|duracell'],
  ['lampadina', 'Lampadine', 'lampadina', 'casa', 'C', 0, 'pz', 'lampadina|lampadine|led|faretto|faretti'],
  ['legna', 'Legna da ardere', 'legna', 'casa', 'C', 0, 'conf', 'legna|legna da ardere|legna per camino|ciocchi|ceppi|ceppo|pellet|carbonella|bricchetti|tronchi|tronco|fascine|legnetti'],
  ['fiammiferi', 'Fiammiferi e accendini', 'fiammiferi', 'casa', 'C', 0, 'pz', 'fiammiferi|accendino|accendini|accendigas|accendifuoco|diavolina'],
];

const LOC = { F: 'frigo', Z: 'freezer', D: 'dispensa', S: 'spezie', C: 'casa' };
const CAT_ROLE = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.role]));

export const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export const CATALOG = ROWS.map(([key, name, icon, cat, loc, days, unit, kw, role]) => ({
  key,
  name,
  icon,
  cat,
  loc: LOC[loc],
  days,
  unit,
  role: role || CAT_ROLE[cat],
  kws: [norm(name), key, ...String(kw || '').split('|').map(norm).filter(Boolean)],
}));

export const BY_KEY = Object.fromEntries(CATALOG.map((f) => [f.key, f]));
export const OTHER = { key: 'altro', name: 'Altro', icon: '1f4e6', cat: 'dispensa', loc: 'dispensa', days: 0, unit: 'pz', role: 'extra', kws: [] };

const stem = (w) => (w.length > 4 ? w.replace(/[aeio]$/, '') : w);

// Trova il cibo del catalogo che assomiglia di più a un testo libero ("mele golden", "Penne rigate Barilla"...)
// riga che comincia con "farina" (anche dopo la quantità)
export const FARINA_HEAD = /^\s*([\d.,/]+\s*(kg|g|gr|grammi|etti?|cucchia\w*|tazz\w*|bicchier\w*|cups?)?\s+)?(di\s+)?(farina|farine|flour)\b/;
function baseMatch(t) {
  let best = null;
  let bestScore = 0;
  let pos = -1;
  for (const f of CATALOG) {
    for (const kw of f.kws) {
      let score = 0;
      let at = t.indexOf(' ' + kw + ' ');
      if (at >= 0) score = kw.length * 2 + 3;
      else if (kw.length >= 4 && (at = t.indexOf(' ' + stem(kw))) >= 0) score = stem(kw).length * 2;
      if (score > bestScore) (bestScore = score), (best = f), (pos = at);
    }
  }
  return { best, pos };
}

// Parti e derivati: "semi di finocchio" sono una spezia, non finocchi; "succo d'arancia" è succo, non arance.
// Se la parola che dice COSA è il prodotto viene prima del cibo intero, vince quella.
const SPICE_SEEDS = 'finocchi\\w*|cumino|anice|coriandolo|carvi|senape|aneto|fieno greco|sedano|papavero|nigella|cardamomo|ajowan|kummel';
const DERIVED_HEADS = [
  [new RegExp(` semi( di| del| della| dei)? (${SPICE_SEEDS})\\b`), 'spezie'],
  [/ semi\b/, 'semi'],
  [/ (concentrato|doppio concentrato|triplo concentrato|estratto) (di )?pomodor/, 'passata'],
  [/ (succo|succhi|spremuta|nettare|centrifugato|estratto)\b/, 'succo'],
  [/ (olio|oli)\b/, 'olio'],
  [/ aceto\b/, 'aceto'],
  [/ (marmellata|marmellate|confettura|confetture|composta|gelatina di frutta)\b/, 'marmellata'],
  [/ (latte|bevanda|drink) (di |d |al |alla |alle |allo |ai )?(cocco|mandorl|soia|riso|avena|nocciol|anacard|farro)/, 'lattevegetale'],
  [/ (burro|crema|pasta) (di |d |alle |al )?(arachid|nocciol|mandorl|pistacch|anacard)/, 'cremanocciola'],
  [/ (vellutata|vellutate|minestrone|minestra|zuppa|passato di|crema di (verdur|zucc|funghi|porri|patat|carot|ceci|lenticch|piselli|asparag|broccol|cavol|spinac|pomodor|topinambur))/, 'zuppa'],
  [/ brodo\b/, 'brodo'],
  [/ (dado|dadi|granulare)\b/, 'dado'],
  [/ (aroma|aromi|essenza|scorza|scorze|zeste|buccia|bucce|baccello|baccelli)\b/, 'spezie'],
  [/ (foglie|foglia) (di )?(alloro|salvia|basilico|menta|lime|curry|rosmarino)/, 'erbe'],
  [/ (tisana|tisane|infuso|infusi|camomilla)\b/, 'te'],
  [/ (te|the) (al|alla|allo|ai|agli|alle|di|verde|nero|freddo)\b/, 'te'],
  [/ chips\b/, 'patatine'],
  [/ (gelato|gelati|sorbetto)\b/, 'gelato'],
  [/ (biscotti|biscotto|frollini|wafer)\b/, 'biscotti'],
  [/ (torta|plumcake|plum cake)\b/, 'torta'],
  [/ (crostata|crostatine)\b/, 'crostata'],
  [/ (yogurt|yoghurt)\b/, 'yogurt'],
  [/ (caramelle|caramella|gommose|chewing gum)\b/, 'caramelle'],
  [/ (liquore|grappa|amaro|limoncello)\b/, 'liquore'],
  [/ (sciroppo|bibita)\b/, 'bibita'],
  [/ (pate|paté|patè)\b/, 'hummus'],
  [/ (cracker|crackers)\b/, 'cracker'],
  [/ (grissini|grissino)\b/, 'grissini'],
  [/ (gallette|galletta)\b/, 'gallette'],
  [/ (patatine|patatina)\b/, 'patatine'],
  [/ sale\b/, 'sale'],
  [/ insalata di (mare|riso|pasta|pollo|farro|polpo|orzo|cereali)\b/, 'insalatapronta'],
  [/ pasta (?!sfoglia|brise|frolla|fillo|phyllo|di sale|d acciughe|di acciughe|madre|di mandorl|di pistacch)/, 'pasta'],
];
// cibi che sono derivati o parti di un altro (per non confonderli con l'intero)
export const DERIVED_KEYS = new Set('spezie semi passata succo olio aceto marmellata lattevegetale cremanocciola zuppa brodo dado erbe erbesecche te patatine gelato torta crostata caramelle liquore bibita hummus insalatapronta sugo farina salsaasia'.split(' '));
// verdure ed erbe in polvere o disidratate: spezie
const DRIED = / (in polvere|polvere|granulat\w*|disidratat\w*|liofilizzat\w*)\b/;
const DRY_TO_SPICE = new Set(['aglio', 'cipolla', 'zenzero', 'peperoncino', 'sedano', 'carota', 'pomodoro', 'funghi', 'erbe', 'finocchio', 'limone', 'arancia']);

export function matchFood(text) {
  const t = ' ' + norm(text) + ' ';
  if (t.trim() === '') return null;
  let { best, pos } = baseMatch(t);
  // "farina di mandorle" è farina (di un tipo), non mandorle
  if (FARINA_HEAD.test(t) && BY_KEY.farina) return BY_KEY.farina;
  // "Salsa coreana ai granchi", "Sugo al tonno": è un sugo, non granchio o tonno
  if (best && /^\s*(salsa|salse|sugo|sughetto|condimento|crema spalmabile)\b/.test(t) && !['pesto', 'sugo', 'maionese', 'ketchup', 'senape', 'soia', 'passata', 'pelati', 'salsaasia', 'cremanocciola'].includes(best.key)) return BY_KEY.sugo || best;
  if (!best) return null;
  // parte o derivato nominato prima del cibo intero
  let head = null;
  for (const [re, key] of DERIVED_HEADS) {
    const m = re.exec(t);
    if (m && m.index < pos && (!head || m.index < head.at)) head = { at: m.index, key };
  }
  if (head && BY_KEY[head.key] && head.key !== best.key) {
    // il cibo trovato è già un derivato dello stesso genere (es. "olio di sesamo", "semi di sesamo", "succo" con "succo di frutta")
    const sameKind = { olio: ['oliosesamo'], semi: ['sesamo'], spezie: ['pepe', 'erbesecche', 'sale'], erbe: ['erbesecche'], pasta: ['spaghetti', 'ravioli', 'gnocchi', 'noodles'], patatine: ['patatinefritte'], cremanocciola: ['sesamo'], te: ['matcha'], bibita: ['succo'], liquore: ['vino', 'birra', 'mirin'] };
    if (!(sameKind[head.key] || []).includes(best.key)) return BY_KEY[head.key];
  }
  if (DRIED.test(t) && DRY_TO_SPICE.has(best.key) && BY_KEY.spezie) return BY_KEY.spezie;
  // "Scatolette Cesar per cane", "Manzo per cani": è cibo per il cane, non per te
  if (best.cat !== 'animali' && / (cane|cani|cucciolo|cuccioli|dog|dogs)\b/.test(t) && !/ hot dog/.test(t)) return / (secc\w*|crocc\w*)\b/.test(t) ? BY_KEY.crocchette : BY_KEY.umidocane;
  return best;
}

// Se il nome indica un derivato o una parte ("semi di finocchio", "latte di cocco") restituisce il cibo giusto, altrimenti null
export function derivedFood(name) {
  const t = ' ' + norm(name || '') + ' ';
  const naive = baseMatch(t).best;
  const now = matchFood(name || '');
  return now && naive && now.key !== naive.key ? now : null;
}

// Cibo da correggere: assegnato in automatico (era quello che avrebbe dato il nome) ma il nome indica un derivato
// Icona e tipo aggiornati all'apertura dell'app, per i cibi che non hai sistemato a mano:
// - cibo che prima non riconoscevo ("Altro") e ora sì (es. le crocchette dopo il pack per il cane);
// - tipo assegnato in automatico ma sbagliato (vedi fixedFood);
// - icona rimasta quella generica del pacco, oppure un'icona che non esiste più.
export function refreshedItem(item, iconExists = () => true) {
  if (!item || !item.name) return null;
  const patch = {};
  let food = BY_KEY[item.food];
  const unknown = !food || item.food === 'altro';
  if (unknown) {
    const m = matchFood(item.name) || (item.brand ? matchFood(item.brand) : null);
    if (m) {
      food = m;
      patch.food = m.key;
      if (!item.catSet) patch.cat = m.cat;
    }
  } else {
    let f = fixedFood(item);
    // nome che ora riconosco meglio (es. "Pizzoccheri" era finito tra la pasta): cambio solo se il tipo di prima
    // non compare per niente nel nome
    if (!f) {
      const t = ' ' + norm(item.name) + ' ';
      const now = matchFood(item.name);
      if (now && now.key !== item.food && !food.kws.some((kw) => t.includes(' ' + kw + ' ') || (kw.length >= 4 && t.includes(' ' + stem(kw))))) f = now;
    }
    if (f) {
      food = f;
      Object.assign(patch, { food: f.key, cat: f.cat });
    }
  }
  if (food && !item.iconSet && item.icon !== food.icon && (patch.food || !item.icon || item.icon === OTHER.icon || !iconExists(item.icon))) patch.icon = food.icon;
  return Object.keys(patch).length ? patch : null;
}

export function fixedFood(item) {
  if (!item || !item.name || !item.food) return null;
  const t = ' ' + norm(item.name) + ' ';
  const naive = baseMatch(t).best;
  if (!naive || naive.key !== item.food) return null;
  const now = matchFood(item.name);
  return now && now.key !== item.food ? now : null;
}

export const roleOf = (item) => {
  const f = BY_KEY[item.food];
  if (f) return f.role;
  // cibi fuori catalogo: mai trattati come condimenti, così si possono mettere nei pasti
  const r = CAT_ROLE[item.cat] || 'extra';
  return r === 'cond' ? 'extra' : r;
};

// Quantità proposte con un tocco, per unità
export const PRESETS = {
  g: [100, 150, 200, 250, 300, 500, 750, 1000],
  kg: [0.5, 1, 1.5, 2, 3, 5],
  ml: [200, 250, 330, 500, 750, 1000],
  l: [0.5, 1, 1.5, 2, 6],
  pz: [1, 2, 3, 4, 6, 12],
  conf: [1, 2, 3, 4, 6],
};
// Porzioni proposte quando metti un cibo in un pasto
export const PORTIONS = {
  g: [50, 80, 100, 150, 200, 250, 300],
  kg: [0.1, 0.2, 0.3, 0.5],
  ml: [100, 150, 200, 250, 330],
  l: [0.1, 0.2, 0.25, 0.5],
  pz: [1, 2, 3, 4],
  conf: [1, 2],
};

// Nomi inglesi (prodotti americani, scontrini, etichette): servono per riconoscere il cibo
const EN_KW = {
  // casa (categorie di Open Products Facts / Open Beauty Facts, in inglese)
  detersivolavatrice: 'laundry detergent|laundry detergents|laundry|washing powder|washing liquid|laundry capsules',
  ammorbidente: 'fabric softener|fabric softeners|softener',
  pastiglielavastoviglie: 'dishwasher tablets|dishwasher detergent|dishwasher detergents|dishwasher capsules',
  smacchiatore: 'stain remover|stain removers',
  guanti: 'gloves|rubber gloves',
  pellicola: 'cling film|food wrap|plastic wrap',
  sacchigelo: 'freezer bags|food bags|zip bags',
  tovaglioli: 'napkins|paper napkins',
  fazzoletti: 'tissues|paper tissues|facial tissues',
  anticalcare: 'limescale remover|limescale removers|bathroom cleaner|bathroom cleaners',
  vetri: 'glass cleaner|glass cleaners|window cleaner',
  pavimenti: 'floor cleaner|floor cleaners',
  wc: 'toilet cleaner|toilet cleaners|toilet blocks',
  shampoo: 'shampoo|shampoos|conditioner|conditioners',
  dentifricio: 'toothpaste|toothpastes|toothbrush|toothbrushes|mouthwash',
  deodorante: 'deodorant|deodorants|antiperspirant',
  profumatore: 'air freshener|air fresheners',
  insetticida: 'insecticide|insecticides|insect repellent',
  pile: 'batteries|battery',
  lampadina: 'light bulb|light bulbs|led bulbs',
  fiammiferi: 'matches|lighter|lighters',
  legna: 'firewood|wood pellets|pellets|charcoal|logs|kindling',
  salelavastoviglie: 'dishwasher salt',
  detersivopiatti: 'dishwashing liquid|dishwashing liquids|dish soap|washing up liquid',
  spugne: 'sponge|sponges|cleaning cloths|microfiber cloths',
  cartaforno: 'baking paper|parchment paper',
  alluminio: 'aluminium foil|aluminum foil',
  sacchi: 'bin bags|trash bags|garbage bags',
  cartaigienica: 'toilet paper|toilet tissue',
  cartacucina: 'kitchen paper|kitchen rolls|paper towels',
  candeggina: 'bleach|bleaches|disinfectant|disinfectants',
  sgrassatore: 'household cleaners|cleaning products|cleaners|degreaser|degreasers|surface cleaner',
  sapone: 'soap|soaps|hand soap|shower gel|shower gels|body wash',
  pomodoro: 'tomato|tomatoes|cherry tomatoes',
  insalata: 'lettuce|salad|iceberg|romaine|mixed greens|cabbage|kale',
  spinaci: 'spinach|baby spinach',
  rucola: 'arugula|rocket',
  carota: 'carrot|carrots|baby carrots',
  patata: 'potato|potatoes',
  patatadolce: 'sweet potato|sweet potatoes|yam|yams',
  cipolla: 'onion|onions|shallot|shallots|scallions|green onions',
  aglio: 'garlic',
  zucchina: 'zucchini|courgette',
  melanzana: 'eggplant|aubergine',
  peperone: 'bell pepper|bell peppers|peppers|capsicum',
  peperoncino: 'chili|chilli|chilies|jalapeno|hot pepper',
  cetriolo: 'cucumber|cucumbers|pickles',
  broccoli: 'broccoli',
  friarielli: 'broccoli rabe|rapini',
  cavolfiore: 'cauliflower',
  finocchio: 'fennel',
  funghi: 'mushroom|mushrooms',
  mais: 'corn|sweet corn',
  avocado: 'avocado|avocados',
  sedano: 'celery',
  topinambur: 'jerusalem artichoke|jerusalem artichokes|sunchoke|sunchokes',
  zampone: 'zampone|cotechino',
  ossa: 'bones|soup bones|marrow bones|beef bones',
  odori: 'soffritto mix|mirepoix|soup greens',
  porro: 'leek|leeks',
  asparagi: 'asparagus',
  carciofo: 'artichoke|artichokes',
  radicchio: 'radicchio|red cabbage',
  fagiolini: 'green beans|string beans',
  piselli: 'peas|green peas',
  zucca: 'pumpkin|squash|butternut squash',
  barbabietola: 'beet|beets|beetroot|radish|radishes',
  zenzero: 'ginger',
  erbe: 'basil|parsley|rosemary|sage|mint|herbs|thyme|cilantro|coriander|dill',
  olive: 'olives',
  verduresurgelate: 'frozen vegetables|frozen veggies',
  mela: 'apple|apples',
  melaverde: 'green apple|green apples|granny smith',
  pera: 'pear|pears',
  banana: 'banana|bananas',
  arancia: 'orange|oranges|blood orange',
  mandarino: 'mandarin|mandarins|tangerine|tangerines|clementine|clementines|satsuma',
  limone: 'lemon|lemons|lime|limes',
  fragola: 'strawberry|strawberries|raspberries',
  ciliegia: 'cherry|cherries',
  uva: 'grapes',
  pesca: 'peach|peaches|apricot|apricots|nectarine|nectarines',
  prugna: 'plum|plums|prunes',
  fico: 'fig|figs',
  kiwi: 'kiwi|kiwis',
  kaki: 'persimmon|persimmons|sharon fruit',
  melograno: 'pomegranate|pomegranates|pomegranate seeds|pomegranate arils',
  ananas: 'pineapple',
  mango: 'mango|mangos|papaya',
  melone: 'melon|cantaloupe|honeydew',
  anguria: 'watermelon',
  mirtilli: 'blueberries|blackberries|berries',
  cocco: 'coconut',
  noci: 'walnuts|nuts|hazelnuts|pistachios|cashews|pecans|mixed nuts',
  mandorle: 'almonds|pine nuts',
  arachidi: 'peanuts|peanut butter',
  castagne: 'chestnuts',
  petto: 'chicken breast|chicken breasts|chicken|chicken tenders',
  cosce: 'chicken thighs|drumsticks|chicken legs',
  alette: 'chicken wings|wings|buffalo wings',
  pollointero: 'whole chicken|rotisserie chicken',
  bistecca: 'steak|beef|veal|sirloin|ribeye|tenderloin|roast beef',
  macinato: 'ground beef|minced meat|ground meat|meatballs|ground turkey',
  hamburger: 'burger|burgers|patties',
  salsiccia: 'sausage|sausages|bratwurst|italian sausage',
  wurstel: 'hot dogs|hot dog|frankfurters|wieners',
  pancetta: 'bacon',
  prosciutto: 'ham|deli meat|cold cuts|turkey slices|sliced turkey',
  salame: 'salami|pepperoni',
  maiale: 'pork|pork chops|ribs|pork loin|pulled pork',
  tacchino: 'turkey',
  cotoletta: 'breaded cutlet|chicken nuggets|nuggets|schnitzel',
  costata: 't-bone|bone-in steak',
  agnello: 'lamb|mutton',
  coniglio: 'rabbit',
  spiedini: 'skewers',
  kebab: 'gyro|gyros|shawarma',
  pesce: 'fish|cod|sea bass|sea bream|trout|tilapia|swordfish|fish fillet|haddock|halibut',
  salmone: 'salmon|smoked salmon',
  tonno: 'tuna|canned tuna|sardines|anchovies|mackerel',
  gamberi: 'shrimp|prawns',
  calamari: 'squid|calamari|cuttlefish',
  polpo: 'octopus',
  cozze: 'mussels|clams|shellfish|seafood',
  granchio: 'crab|imitation crab',
  bastoncini: 'fish sticks|fish fingers',
  pescefritto: 'fried fish|tempura',
  aragosta: 'lobster',
  ostriche: 'oysters|scallops',
  latte: 'milk|whole milk|skim milk|2% milk',
  lattevegetale: 'latte di cocco|almond milk|oat milk|soy milk|plant milk|rice milk|coconut milk',
  yogurt: 'yogurt|yoghurt|greek yogurt',
  uova: 'egg|eggs|egg yolk|egg yolks|egg white|egg whites|yolk|yolks',
  formaggio: 'cheese|cheddar|swiss cheese|gouda|feta|provolone|american cheese|cheese slices|monterey jack',
  parmigiano: 'parmesan|grated cheese|parmesan cheese',
  mozzarella: 'mozzarella|string cheese',
  ricotta: 'cream cheese|cottage cheese|goat cheese',
  burro: 'butter|margarine',
  panna: 'cream|heavy cream|whipping cream|sour cream|half and half',
  tofu: 'tofu|tempeh|seitan',
  budino: 'pudding|custard',
  pasta: 'penne|macaroni|fusilli|rigatoni|farfalle|mac and cheese',
  spaghetti: 'spaghetti|linguine|fettuccine|angel hair',
  riso: 'rice|basmati|jasmine rice|quinoa|couscous|barley|bulgur',
  pane: 'bread|loaf|sandwich bread|buns|rolls|bagel|bagels',
  baguette: 'baguette',
  piadina: 'tortillas|tortilla|wraps|wrap|pita|flatbread',
  ravioli: 'tortellini|filled pasta|lasagna sheets',
  cracker: 'crackers|rusks|breadcrumbs',
  grissini: 'breadsticks',
  gallette: 'rice cakes|corn cakes',
  erbesecche: 'dried thyme|dried oregano|dried basil|dried parsley|dried rosemary|dried sage|dried marjoram|dried herbs|italian seasoning|herbes de provence|bay leaves',
  farina: 'flour|cornmeal|semolina|cornstarch|almond flour|coconut flour|rice flour|chickpea flour|oat flour|rye flour|spelt flour|buckwheat flour|whole wheat flour|bread flour|all purpose flour|potato starch',
  cereali: 'cereal|cereals|corn flakes|granola|muesli|oats|oatmeal|porridge',
  noodles: 'ramen|udon|soba|rice noodles|instant noodles',
  croissant: 'croissant|croissants|pastry|pastries',
  sandwich: 'sandwich|sandwiches',
  pancake: 'pancakes|crepes|waffles',
  passata: 'tomato sauce|tomato puree|marinara|tomato paste',
  pelati: 'canned tomatoes|canned goods|canned',
  legumi: 'beans|lentils|kidney beans|black beans|pinto beans|fava beans|baked beans',
  ceci: 'chickpeas|garbanzo beans|garbanzos',
  olio: 'oil|olive oil|extra virgin olive oil|vegetable oil|canola oil|sunflower oil',
  aceto: 'vinegar|balsamic vinegar',
  sale: 'salt',
  pepe: 'black pepper|pepper',
  zucchero: 'sugar|brown sugar|sweetener',
  spezie: 'spices|oregano|paprika|curry|turmeric|cinnamon|nutmeg|cumin|vanilla|vanilla extract|vanilla bean|cloves|cardamom',
  dado: 'bouillon|stock cube|yeast|baking soda|baking powder',
  brodo: 'broth|stock|chicken broth',
  sugo: 'pasta sauce|capers',
  maionese: 'mayo|mayonnaise|ranch|salad dressing|dressing',
  ketchup: 'ketchup|bbq sauce|barbecue sauce|hot sauce|sriracha',
  senape: 'mustard',
  soia: 'soy sauce|teriyaki|worcestershire',
  miele: 'honey|maple syrup|syrup',
  marmellata: 'jam|jelly|marmalade|preserves',
  cremanocciola: 'hazelnut spread|chocolate spread',
  caffe: 'coffee|espresso|coffee beans|ground coffee|coffee pods|k-cups',
  te: 'tea|herbal tea|chamomile|green tea',
  biscotti: 'cookies|cookie|biscuits|wafers',
  cioccolato: 'chocolate|chocolate bar|candy bar|cocoa',
  merendine: 'snack cakes|twinkies',
  patatine: 'chips|potato chips|tortilla chips|pretzels|crisps',
  patatinefritte: 'french fries|fries|hash browns|tater tots',
  popcorn: 'popcorn',
  gelato: 'ice cream|sorbet|frozen yogurt',
  ghiaccioli: 'popsicle|popsicles|ice pops|ice cream cones',
  torta: 'cake|cheesecake',
  crostata: 'pie|tart',
  ciambella: 'donut|donuts|doughnut|doughnuts',
  muffin: 'muffin|muffins|cupcakes|cupcake',
  caramelle: 'candy|candies|gummies|gummy bears|licorice|sweets',
  acqua: 'water|sparkling water|mineral water|bottled water',
  succo: 'juice|orange juice|apple juice|lemonade|iced tea',
  bibita: 'soda|coke|pepsi|sprite|soft drink|soft drinks|energy drink|root beer|diet coke',
  birra: 'beer|beers|lager|ale|ipa',
  vino: 'wine|red wine|white wine|rose wine',
  spumante: 'champagne|sparkling wine',
  liquore: 'liquor|liqueur|whiskey|whisky|vodka|rum|gin|tequila|bourbon|brandy|cognac|alcohol',
  avanzi: 'leftovers|leftover',
  zuppa: 'soup|chili|stew',
  insalatapronta: 'salad kit|salad bowl',
  piattopronto: 'ready meal|frozen dinner|tv dinner|microwave meal|lasagna|meal prep',
  asporto: 'takeout|take out|takeaway|chinese food',
  hummus: 'guacamole|salsa|dip',
  falafel: 'veggie burger|plant-based burger|plant based burger',
  pizzasurgelata: 'frozen pizza',
  miso: 'miso paste|white miso|red miso',
  nori: 'nori|seaweed sheets|roasted seaweed|sushi nori|laver',
  alghe: 'seaweed|kelp|kombu|wakame|hijiki|agar',
  wasabi: 'wasabi paste',
  mirin: 'mirin|sake|rice wine|shaoxing wine|cooking wine|soju|makgeolli',
  panko: 'panko|panko breadcrumbs',
  dashi: 'dashi|hondashi|bonito flakes',
  edamame: 'edamame|soybeans',
  matcha: 'matcha|matcha powder|green tea powder',
  onigiri: 'rice ball|rice balls',
  mochi: 'mochi|dango|daifuku',
  kamaboko: 'fish cake|fish cakes',
  ravioliasia: 'dumplings|potstickers|gyoza|wontons|bao buns|steamed buns|dim sum',
  involtini: 'spring rolls|egg rolls',
  salsaasia: 'oyster sauce|hoisin sauce|hoisin|black bean sauce|chili crisp|chili oil|xo sauce|fish sauce|ponzu|tonkatsu sauce',
  oliosesamo: 'sesame oil|toasted sesame oil',
  semi: 'pumpkin seeds|sunflower seeds|chia seeds|flax seeds|flaxseed|linseed|hemp seeds',
  sesamo: 'sesame seeds|sesame|tahini|furikake',
  germogli: 'bean sprouts|mung bean sprouts|sprouts',
  pakchoi: 'bok choy|pak choi|napa cabbage|chinese cabbage',
  bambu: 'bamboo shoots|bamboo',
  cartadiriso: 'rice paper|spring roll wrappers|wonton wrappers|dumpling wrappers|gyoza wrappers',
  kimchi: 'kimchi',
  gochujang: 'gochujang|doenjang|ssamjang|korean chili paste',
  tteok: 'tteok|tteokbokki|korean rice cakes|topokki',
};

// Macronutriente principale di ogni cibo del catalogo
export const MACROS = [
  { id: 'proteine', name: 'Proteine', short: 'P' },
  { id: 'carboidrati', name: 'Carboidrati', short: 'C' },
  { id: 'grassi', name: 'Grassi', short: 'G' },
  { id: 'fibre', name: 'Fibre', short: 'F' },
];
const CAT_MACRO = { verdura: 'fibre', frutta: 'carboidrati', carne: 'proteine', pesce: 'proteine', latticini: 'proteine', pane: 'carboidrati', dolci: 'carboidrati' };
const MACRO_OVERRIDE = {};
for (const k of 'olive avocado noci mandorle arachidi pancetta salame burro panna olio maionese cremanocciola patatine pesto cocco oliosesamo sesamo'.split(' ')) MACRO_OVERRIDE[k] = 'grassi';
for (const k of 'onigiri mochi ravioliasia involtini tteok panko cartadiriso patata patatadolce mais castagne piselli patatinefritte budino zucchero miele marmellata farina pizza pizzasurgelata sandwich pancake croissant succo bibita gelato ghiaccioli'.split(' ')) MACRO_OVERRIDE[k] = 'carboidrati';
for (const k of 'legumi ceci tofu hummus falafel uova edamame'.split(' ')) MACRO_OVERRIDE[k] = 'proteine';
for (const k of 'sale pepe spezie dado brodo aceto soia senape ketchup acqua caffe te birra vino spumante liquore erbe aglio zenzero peperoncino passata sugo pelati lattevegetale miso nori alghe wasabi mirin dashi matcha salsaasia gochujang kimchi'.split(' ')) MACRO_OVERRIDE[k] = 'nessuno';
for (const k of 'zuppa insalatapronta verduresurgelate'.split(' ')) MACRO_OVERRIDE[k] = 'fibre';

for (const f of CATALOG) {
  const en = EN_KW[f.key];
  if (en) f.kws.push(...en.split('|').map(norm));
  // parole inglesi: servono a riconoscere le ricette straniere, non a chiedere un tipo preciso
  f.en = new Set(en ? en.split('|').map(norm) : []);
  const m = f.key in MACRO_OVERRIDE ? MACRO_OVERRIDE[f.key] : CAT_MACRO[f.cat] || null;
  f.macro = m === 'nessuno' ? null : m;
}

// Macronutriente di un cibo in dispensa: quello salvato (da Gemini/etichetta) o quello del catalogo
export const macroOf = (item) => (item.macro !== undefined && item.macro !== '' ? item.macro : BY_KEY[item.food]?.macro || null);

// Peso medio di un pezzo (g o ml): serve per pesare nei pasti i cibi contati a pezzi
export const PIECE_G = {
  uova: 60, mela: 180, melaverde: 180, pera: 170, banana: 120, arancia: 150, mandarino: 80, limone: 100, kiwi: 75, kaki: 200, melograno: 300, pesca: 150, prugna: 60, fico: 50,
  avocado: 170, pomodoro: 120, zucchina: 200, melanzana: 300, peperone: 160, cetriolo: 300, cipolla: 120, carota: 80, patatadolce: 200,
  finocchio: 250, carciofo: 150, sedano: 400, porro: 200, cavolfiore: 600, broccoli: 400, radicchio: 250, ananas: 1000, melone: 1200,
  mango: 300, cocco: 500, mozzarella: 125, yogurt: 125, budino: 100, formaggio: 200, burro: 250, parmigiano: 300, salame: 200,
  hamburger: 100, bistecca: 250, costata: 600, pollointero: 1200, polpo: 800, pesce: 400, kebab: 350, aragosta: 500, ostriche: 15,
  pane: 100, baguette: 250, croissant: 50, muffin: 80, ciambella: 70, sandwich: 150, pizza: 300, pizzasurgelata: 350, torta: 800,
  crostata: 500, cioccolato: 100, birra: 330, bibita: 330, succo: 200, vino: 750, acqua: 1500, latte: 1000, piattopronto: 350,
  avanzi: 300, asporto: 400, passata: 700, pesto: 190, maionese: 225, ketchup: 300, miele: 500, marmellata: 340, cremanocciola: 400,
  olio: 1000, aceto: 500, insalatapronta: 250,
};
