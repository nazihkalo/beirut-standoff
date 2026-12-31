// The wedding of Lama and Taymour at La Fontaine, 2 January 2027: the words, the mission and who stands where. No drawing here, that is wedding.js.
// A gift for two real people, so nothing here can be failed, and nothing is said about them that nobody told us.
// The two lines of MET stand on their invitation.
export const COUPLE = 'Lama & Taymour', COUPLE_AR = ['لمى', 'تيمور'], MET = { ar: 'نتشرّف بدعوتكم لمشاركتنا في البحرين', en: 'Join us on the island where we met' }, DAY = '2 January 2027', VENUE = 'La Fontaine';

// ---------- the mission ----------
const seat = { do: 'go', at: 'seat', scene: 'wedding', text: 'Walk in and take your seat in the front row' };
/** Where the two errands on the way are, in metres from Bab Al Bahrain: the gold souq, and a street between there and the wedding. */
export const STOPS = { rings: { x: -252, z: 182, name: 'Gold City' }, auntie: { x: 470, z: 200, name: 'Auntie’s street' } };
export const WEDDING = {
  id: 'wedding', by: null, title: COUPLE, giver: 'A friend with an invitation', pay: 2000,
  intro: 'Lama and Taymour are getting married at La Fontaine, and you are invited! One small thing: somebody has to bring the rings. I said you would.',
  steps: [
    { do: 'go', at: 'rings', text: 'Collect the wedding rings at {place}' },
    { do: 'go', at: 'auntie', wheels: true, rider: 'in', look: 'f_lady', text: 'Pick up Auntie, who is almost ready' },
    { do: 'go', at: 'gate', ride: true, rider: 'out', text: 'Drive Auntie to {place} on Hoora Avenue' }, seat],
  outro: 'They are married, the rings were there, and so were you. Now go and dance!',
};
/** For whoever just walks in through the gate. `quiet`: no banner with the number of steps, the names come instead. */
export const WALK_IN = { id: 'wedding-guest', quiet: true, by: null, title: COUPLE, giver: 'A friend with an invitation', pay: 100, steps: [seat], outro: 'You came for a look at the fountain, and stayed for the wedding. Everybody does.' };
export const POST = { first: { name: 'A wedding is about to begin', yes: 'Take a seat', text: 'Lama and Taymour are getting married, right here by the fountain. There is one chair left in the front row, and it looks like yours.' }, again: { name: 'Just married: ' + COUPLE, yes: 'See it all again', text: 'Again? Of course again. Auntie has watched it four times already.' } };
/** What is said as each step of the mission begins, by its number. */
export const ON_THE_WAY = { 1: ['The jeweller', 'Two rings, one box. Please do not try them on. Everybody tries them on.'], 2: ['Auntie', 'Drive nicely, habibi. I have done my eyes twice, and I plan to cry only after the kiss.'], 3: ['Auntie', 'Straight in through the gate, to the fountain. Front row! We did not come to sit at the back.'] };

// ---------- the place, in the metres of fontaine-plan.js: u towards the gate, v along the wall ----------
export const ALTAR = 9, APART = 0.5, ARCH = 7.3, ENTER = 21.2, ROWS = [12.4, 13.7, 15, 16.3], CHAIRS = [1.5, 2.2, 2.9, 3.6], ME = [ROWS[0], CHAIRS[0]], KNEES = 0.42, WALK = 0.95;
/** Every chair but the player's, the front row first, so that a phone with fewer guests still has a full front row. */
export const seats = () => ROWS.flatMap((u) => CHAIRS.flatMap((v) => [[u, v], [u, -v]])).filter(([u, v]) => u !== ME[0] || v !== ME[1]);
export const TABLES = [[9.5, 10.3], [15.6, 10.6], [9.5, -9.6], [16.5, -9.4]], CAKE = [6.6, -8.2];

// ---------- the ceremony ----------
const long = (ENTER - ALTAR) / WALK;
/** One part after the other: `s` seconds each, `ask` waits for an answer. Lines are [second, who, what]; what is said fits in a speech bubble. */
export const PARTS = [
  { id: 'wait', s: 6, lines: [[1, 'host', 'Welcome, everybody. Sit, sit!'], [3.4, 'taymour', 'Is my tie straight?']] },
  { id: 'aisle', s: long + 1.2, lines: [[1, 'host', 'Here she comes!'], [long - 6, 'auntie', 'Look at her. Mashallah!'], [long - 2.2, 'taymour', 'Wow.']] },
  { id: 'welcome', s: 5.4, lines: [[0.6, 'host', 'They met on this very island.'], [3, 'host', 'We came for them. And dinner.']] },
  { id: 'rings', s: 1.5, lines: [[0, 'host', 'So. Who has the rings?']], ask: true },
  { id: 'bring', s: 5.6, lines: [[3.6, 'host', 'Bravo. Everybody breathe.']] },
  { id: 'him', s: 5.6, lines: [[0.4, 'host', 'Taymour, do you take Lama?'], [3, 'taymour', 'I do. With all my heart.']] },
  { id: 'her', s: 5.6, lines: [[0.4, 'host', 'Lama, do you take Taymour?'], [3, 'lama', 'I do. Always.']] },
  { id: 'kiss', s: 6.5, lines: [[0.3, 'host', 'Then kiss! Yalla!'], [3.6, 'auntie', 'I am not crying. You are.']] },
  { id: 'party', s: 8, lines: [[1.2, 'guest', 'Alf mabrouk!'], [3.6, 'host', 'To Lama and Taymour!']] },
];
export const RINGS = { who: 'The friend with the microphone', title: 'Who has the rings?', text: 'Everybody turns round and looks at you. There is a small box in your pocket.', options: [{ label: 'Here they are. They were never in danger', say: 'Here. Never in danger.' }, { label: 'Check every pocket first', say: 'Wait. No. Not here. Yes!' }, { label: 'Look at Auntie, in panic', say: 'Auntie! ... Oh. I have them.' }] };

// ---------- the music, an old kind of beat with a tune of our own ----------
export const BEAT = 0.25, DRUM = 'DT.TD.T.', TUNE = [62, 0, 66, 0, 69, 0, 67, 66, 64, 0, 67, 0, 66, 64, 62, 0, 62, 0, 66, 0, 69, 0, 71, 69, 67, 66, 64, 66, 62, 0, 0, 0];
export const hertz = (n) => 440 * 2 ** ((n + 12 - 69) / 12);
