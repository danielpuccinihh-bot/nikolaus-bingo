// Einstellungen für das Nikolaus-Bingo.
// API_URL: die Web-App-URL aus Google Apps Script (siehe ANLEITUNG.md).
// Leer lassen = jeder spielt nur lokal, ohne Rangliste.
window.API_URL = 'https://script.google.com/macros/s/AKfycbwvEhxwUUwAq1fHx5dVomRNXBcxT8MEL0QLaJFronaYgC1PmQox9F-ajoz6WLSpslQ/exec';

// Wird in den Kartenzufall eingerechnet. Ändern = alle bekommen neue Karten
// und jedes Handy fragt wieder nach dem Namen.
window.SEED = 'alster-nikolaus-2026-v2';

// Zeilen in der Tabelle, die älter sind, werden ignoriert (Neustart ohne Tabelle leeren).
window.RESET_AFTER = Date.parse('2026-12-05T11:00:00Z');

// Mitte der Karte, immer abgehakt.
window.FREE = { id: 'free', e: '🍷', t: 'Glühwein in der Hand' };

// Pool: Jede Karte zieht 24 davon. id nie ändern, Text darf man anpassen.
window.FIELDS = [
  // Am Wasser
  { id: 'schwan',    e: '🦢', t: 'Ein Schwan, der das Winterquartier geschwänzt hat' },
  { id: 'ruderer',   e: '🚣', t: 'Ruderer oder Paddler im Eiswasser' },
  { id: 'dampfer',   e: '⛴️', t: 'Alsterdampfer fährt vorbei' },
  { id: 'segel',     e: '⛵', t: 'Segelboot, das noch nicht im Winterlager ist' },
  { id: 'baum',      e: '🎄', t: 'Jemand schleppt einen Weihnachtsbaum' },
  { id: 'enten',     e: '🦆', t: 'Jemand füttert Enten (verboten!)' },
  { id: 'steg',      e: '✨', t: 'Steg oder Bootshaus mit Lichterkette' },
  { id: 'polizei',   e: '🚤', t: 'Polizei- oder Feuerwehrboot' },
  { id: 'eis',       e: '🧊', t: 'Jemand testet, ob die Alster schon zufriert' },

  // Hamburg-Kulisse
  { id: 'turm',      e: '🗼', t: 'Fernsehturm im Gruppenfoto' },
  { id: 'villa',     e: '🏛️', t: '„Hier würde ich wohnen“ vor einer Villa' },
  { id: 'lastenrad', e: '🚲', t: 'Lastenrad mit Kind oder Hund drin' },
  { id: 'fenster',   e: '🕯️', t: 'Villenfenster mit Schwibbogen oder Stern' },
  { id: 'fotofrage', e: '🤳', t: 'Fremde bitten euch, ein Foto von ihnen zu machen' },
  { id: 'hummel',    e: '🐝', t: '„Hummel Hummel“ und ein Fremder antwortet' },
  { id: 'chor',      e: '🎶', t: 'Alle singen zusammen ein Weihnachtslied' },
  { id: 'see',       e: '🌊', t: 'Jemand nennt die Alster „See“' },
  { id: 'tourist',   e: '🗺️', t: 'Tourist fragt euch nach dem Weg' },
  { id: 'bruecke',   e: '🌉', t: 'Gruppenpose auf einer Brücke' },

  // Andere Leute
  { id: 'jogger',    e: '🏃', t: 'Jogger mit Weihnachtsmütze' },
  { id: 'hund',      e: '🐕', t: 'Hund im Pulli oder Mantel' },
  { id: 'hundspring',e: '🐾', t: 'Fremder Hund springt jemanden an' },
  { id: 'kiwa',      e: '👶', t: 'Drei Kinderwagen auf einmal' },
  { id: 'paar',      e: '💑', t: 'Knutschendes Paar auf einer Bank' },
  { id: 'nikolaus',  e: '🎅', t: 'Fremder im Nikolaus-Kostüm' },
  { id: 'gang',      e: '🍻', t: 'Ein anderer Glühwein-Trupp' },
  { id: 'prost',     e: '🥂', t: 'Prost mit Fremden' },
  { id: 'foto',      e: '📸', t: 'Ein Fremder fotografiert die Gruppe' },
  { id: 'flirt',     e: '😏', t: 'Jemand flirtet mit einer fremden Person' },
  { id: 'leihen',    e: '🧣', t: 'Jemand leiht jemandem Schal oder Handschuhe' },

  // Die Gruppe
  { id: 'kleckern',  e: '💦', t: 'Glühwein auf der Jacke' },
  { id: 'becher',    e: '🫗', t: 'Becher fällt runter' },
  { id: 'rutsch',    e: '🤸', t: 'Jemand stolpert oder rutscht' },
  { id: 'pinkeln',   e: '🚽', t: 'Jemand muss pinkeln, kein Klo in Sicht' },
  { id: 'busch',     e: '🌳', t: 'Jemand pinkelt in den Busch' },
  { id: 'weit',      e: '😩', t: '„Wie weit ist es noch?“' },
  { id: 'nuechtern', e: '🧐', t: '„Ich bin gar nicht betrunken“' },
  { id: 'ex',        e: '💔', t: 'Jemand redet über den/die Ex' },
  { id: 'arbeit',    e: '💼', t: 'Jemand redet über die Arbeit' },
  { id: 'lastxmas',  e: '🎤', t: 'Jemand singt „Last Christmas“' },
  { id: 'film',      e: '🎬', t: 'Weihnachtsfilm-Zitat' },
  { id: 'tanz',      e: '💃', t: 'Spontaner Tanz' },
  { id: 'kuss',      e: '💋', t: 'Kuss innerhalb der Gruppe' },
  { id: 'umarmung',  e: '🤗', t: 'Gruppenumarmung' },
  { id: 'handschuh', e: '🧤', t: 'Jemand verliert Handschuh oder Mütze' },
  { id: 'falsch',    e: '🔀', t: 'Jemand trinkt aus dem falschen Becher' },
  { id: 'leer',      e: '🫙', t: 'Eine Thermoskanne ist leer' },
  { id: 'sprach',    e: '🎙️', t: 'Sprachnachricht über eine Minute' },
  { id: 'bank',      e: '🪑', t: '„Nur kurz hinsetzen“ auf einer Bank' },
  { id: 'joggen',    e: '🏅', t: '„Nächstes Jahr laufe ich die Runde joggend“' },
  { id: 'akku',      e: '🔋', t: 'Ein Handy-Akku gibt auf' },
  { id: 'geheim',    e: '🤫', t: 'Jemand verrät ein Geheimnis' },
];

// Sprüche, wenn jemand anderes Bingo hat. {name} wird ersetzt.
window.DRINK_LINES = [
  'Alle außer {name}: einen Schluck!',
  '{name} hat Bingo. Ihr anderen: Becher hoch!',
  'Prost auf {name}! Alle anderen trinken.',
  '{name} schaut zu, wie ihr trinkt.',
];
