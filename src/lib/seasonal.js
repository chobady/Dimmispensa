// Frutta e verdura di stagione, mese per mese.
// Fonti: calendario Altroconsumo "Cosa c'è di buono questo mese?" (progetto La Spesa che Sfida)
// e calendario WWF "Il calendario della frutta e verdura di stagione" (da cui vengono i tipi di cavolo e broccolo).
// [nome, f=frutta v=verdura, mesi di stagione, mesi di primizie o tardive, 1 = esotico (importato)]
const DATA = [
  ['Aglio', 'v', [4, 5, 6, 7, 8, 9, 10, 11], []],
  ['Albicocca', 'f', [6, 7], [8]],
  ['Alchechengi', 'f', [7, 8, 9], []],
  ['Ananas', 'f', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [], 1],
  ['Anguria', 'f', [6, 7, 8], []],
  ['Arancia', 'f', [1, 2, 3, 4, 11, 12], []],
  ['Asparago', 'v', [3, 4, 5, 6], []],
  ['Avocado', 'f', [1, 2, 3, 4, 12], [11], 1],
  ['Banana', 'f', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [], 1],
  ['Barbabietola', 'v', [1, 2, 8, 9, 10, 11, 12], []],
  ['Bietole', 'v', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], []],
  ['Cavolini di Bruxelles', 'v', [1, 2, 3, 9, 10, 11, 12], []],
  ['Broccolo romanesco', 'v', [1, 2, 3, 9, 10, 11, 12], []],
  ['Cachi', 'f', [10, 11, 12], []],
  ['Carciofo', 'v', [1, 2, 3, 12], [4, 11]],
  ['Carota', 'v', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], []],
  ['Castagna', 'f', [10, 11], []],
  ['Cavoli', 'v', [1, 2, 3, 4, 10, 11, 12], []],
  ['Cavolo cappuccio', 'v', [1, 2, 3, 10, 11, 12], []],
  ['Cavolo nero', 'v', [1, 2, 3, 4, 10, 11, 12], []],
  ['Cavolo rosso', 'v', [1, 2, 3, 4, 11, 12], []],
  ['Cavolo verza', 'v', [1, 2, 3, 4, 9, 10, 11, 12], []],
  ['Cetriolo', 'v', [6, 7, 8, 9], []],
  ['Ciliegia', 'f', [6, 7], [5]],
  ['Cime di rapa', 'v', [1, 2, 12], []],
  ['Clementine', 'f', [1, 2, 11, 12], [10]],
  ['Cocco', 'f', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [], 1],
  ['Fagiolini', 'v', [6, 7, 8, 9], [5]],
  ['Fave', 'v', [4, 5, 6, 7], []],
  ['Fico', 'f', [7, 8, 9], [6]],
  ['Finocchio', 'v', [1, 2, 3, 4, 11, 12], [5, 10]],
  ['Fragole', 'f', [5, 6, 7], [4]],
  ['Insalata', 'v', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], []],
  ['Kiwi', 'f', [1, 2, 3, 11, 12], [4]],
  ['Lampone', 'f', [6, 7, 8, 9], [5, 10]],
  ['Lime', 'f', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [], 1],
  ['Limone', 'f', [1, 2, 3, 11, 12], [4, 10]],
  ['Litchi', 'f', [1, 2, 11, 12], [], 1],
  ['Mandarino', 'f', [1, 2, 11, 12], []],
  ['Mango', 'f', [8, 9, 10], [], 1],
  ['Mela', 'f', [1, 2, 9, 10, 11, 12], [3, 4, 8]],
  ['Melanzana', 'v', [7, 8, 9], [6, 10]],
  ['Melograno', 'f', [10, 11], []],
  ['Melone', 'f', [6, 7, 8, 9], [5]],
  ['Mirtillo', 'f', [7, 8, 9], []],
  ['Mora', 'f', [7, 8, 9], []],
  ['Nespole', 'f', [4, 5], []],
  ['Papaya', 'f', [7, 8, 9, 10, 11, 12], [], 1],
  ['Frutto della passione', 'f', [6, 7, 8, 9, 10, 11, 12], [], 1],
  ['Patata', 'v', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], []],
  ['Peperone', 'v', [6, 7, 8, 9], [5, 10]],
  ['Pera', 'f', [1, 8, 9, 10, 11, 12], [2, 3, 4, 5]],
  ['Pesca', 'f', [7, 8], [6, 9]],
  ['Piselli', 'v', [4, 5], [6]],
  ['Pomodoro', 'v', [6, 7, 8, 9], [5]],
  ['Pompelmo', 'f', [1, 2, 3, 4, 11, 12], [5]],
  ['Porro', 'v', [1, 2, 10, 11, 12], []],
  ['Ravanello', 'v', [6, 7, 8, 9], [5, 10]],
  ['Sedano', 'v', [6, 7, 8, 9, 10, 11], [4, 5]],
  ['Spinaci', 'v', [1, 2, 3, 4, 5, 9, 10, 11, 12], []],
  ['Susina', 'f', [7, 8, 9], [6]],
  ['Topinambur', 'v', [1, 2, 3, 10, 11, 12], []],
  ['Uva', 'f', [9, 10, 11], [8, 12]],
  ['Zucca', 'v', [1, 2, 9, 10, 11, 12], [3, 8]],
  ['Zucchina', 'v', [6, 7, 8], [5, 9]],
];

export const SEASONAL = DATA.map(([name, k, season, edge, exotic]) => ({ name, kind: k === 'f' ? 'frutta' : 'verdura', season, edge, exotic: !!exotic }));

export const MONTHS_IT = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

// di stagione in un mese (1-12): pieno, oppure all'inizio/alla fine (primizie e tardive)
export function seasonalFor(month) {
  const out = { verdura: [], frutta: [], esotica: [], margine: [] };
  for (const x of SEASONAL) {
    if (x.season.includes(month)) (x.exotic ? out.esotica : out[x.kind]).push(x);
    else if (x.edge.includes(month) && !x.exotic) out.margine.push(x);
  }
  return out;
}
