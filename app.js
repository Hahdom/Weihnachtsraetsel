// Texte stehen in inhalte.csv und brief.txt. Fortschritt = Anzahl gelöster Fragen.
const app = document.getElementById('app');
let kapitel = [], stationen = [], geschichte = [], ende = '', brief = '';
let fortschritt = Number(localStorage.getItem('fortschritt')) || 0;

const CODE = '261004';
// Pro Kapitel: Minuten und Kilometer für die Übersicht.
const WEGE = { 0: ['5', '0,0'], 1: ['40', '3,1'], 2: ['70', '5,2'], 3: ['70', '4,7'], 4: ['40', '2,2'], 5: ['40','2,5'] };

// Punkte pro gelöstem Rätsel, Abzug je genutzter Hilfe, Sterne nach Anteil der erreichten Punkte.
const PUNKTE = 100;
const ABZUG = { maps: 25, tipp: 50, bonus: -50, aufgeben: 25, weg: 50 }; // bonus ist negativ = Zusatzpunkte
const sterne = anteil => { const n = anteil >= 0.9 ? 3 : anteil >= 0.7 ? 2 : 1; return '★'.repeat(n) + '☆'.repeat(3 - n); };
let hilfen = JSON.parse(localStorage.getItem('hilfen')) || {};

// Liest CSV mit ; wie Excel es speichert, auch mit Anführungszeichen.
function csv(text) {
  const zeilen = [];
  let zeile = [], feld = '', zitat = false;
  text = text.replace(/^\uFEFF/, '') + '\n';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (zitat) {
      if (c !== '"') feld += c;
      else if (text[i + 1] === '"') { feld += '"'; i++; }
      else zitat = false;
    } else if (c === '"' && !feld) zitat = true;
    else if (c === ';' || c === '\n') {
      zeile.push(feld.trim());
      feld = '';
      if (c === '\n') { zeilen.push(zeile); zeile = []; }
    } else feld += c;
  }
  const kopf = zeilen.shift();
  return zeilen.filter(z => z.some(Boolean)).map(z => Object.fromEntries(kopf.map((k, i) => [k, z[i] || ''])));
}

const stationenVon = k => stationen.filter(s => s.kapitel === k.nr);
const startIndex = k => stationen.indexOf(stationenVon(k)[0]);
const fertig = k => fortschritt >= startIndex(k) + stationenVon(k).length;
const zahl = t => parseFloat(String(t).replace(',', '.')) || 0;
const uebung = i => stationen[i].kapitel === '0';
const echte = () => stationen.filter((s, i) => !uebung(i)).length;
const kapitelVon = i => kapitel.find(k => k.nr === stationen[i].kapitel);
const klick = (id, fn) => { const e = document.getElementById(id); if (e) e.onclick = fn; };

const punkteFuer = i => Math.max(0, PUNKTE - Object.keys(hilfen[i] || {}).reduce((a, art) => a + ABZUG[art], 0));
const punkte = (von, bis) => { let p = 0; for (let i = von; i < Math.min(bis, fortschritt); i++) if (!uebung(i)) p += punkteFuer(i); return p; };
const merke = art => { hilfen[fortschritt] = { ...hilfen[fortschritt], [art]: 1 }; localStorage.setItem('hilfen', JSON.stringify(hilfen)); };
const zeigen = id => document.getElementById(id).scrollIntoView({ block: 'center', behavior: 'smooth' });
const plus = p => p ? '<p class="plus">+' + p + ' Punkte</p>' : '';

// Nur zum Testen: Adresse mit ?test zeigt ↺. Setzt ab diesem Rätsel alles zurück.
const TEST = location.search.includes('test');
// ⏭ überspringt das angezeigte Rätsel.
document.addEventListener('click', e => {
  if (e.target.id !== 'skip') return;
  const i = Number(e.target.dataset.i);
  ueberspringe(i + 1);
  weiterNach(i);
});
document.addEventListener('click', e => {
  if (e.target.id !== 'reset') return;
  const i = Number(e.target.dataset.i);
  fortschritt = Math.min(fortschritt, i);
  Object.keys(hilfen).filter(n => n >= fortschritt).forEach(n => delete hilfen[n]);
  localStorage.setItem('fortschritt', fortschritt);
  localStorage.setItem('hilfen', JSON.stringify(hilfen));
  localStorage.removeItem('entschluesselt');
  auftrag(i);
});

// Links Zurück und Home (führt zur Startseite mit dem Geschenk).
const navi = (zurueck = true, home = true) => '<div class="icons links">' +
  (zurueck ? '<button id="zurueck" aria-label="Zurück">←</button>' : '') +
  (home ? '<button id="home" aria-label="Zum Start">🏠</button>' : '') + '</div>';
document.addEventListener('click', e => { if (e.target.id === 'home') geschenk(); });

// Links Navigation, in der Mitte ID und Punktestand, rechts Hilfen.
function kopfzeile(i, mitTipp) {
  const s = stationen[i], k = stationen.filter(x => x.kapitel === s.kapitel);
  return navi() + '<div class="nr">Kapitel ' + s.kapitel + ' · ' + (k.indexOf(s) + 1) + ' von ' + k.length + '<br>' + punkte(0, fortschritt) + ' Punkte</div><div class="icons">' +
    (TEST ? '<button id="reset" data-i="' + i + '" aria-label="Rätsel zurücksetzen">↺</button><button id="skip" data-i="' + i + '" aria-label="Rätsel überspringen">⏭</button>' : '') +
    (s.gps ? '<a id="maps" aria-label="In Maps zeigen" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.gps.replace(/\s/g, '')) + '">📍</a>' : '') + '</div>' +
    (mitTipp ? '<button id="tipp" class="guck" aria-label="Tipp vom Rätselwichtel">' + figur('wichtel') + '</button>' : '');
}

// Wichtelschrift: Jede Ziffer des Codes verschiebt den nächsten Buchstaben um so viele Stellen.
function chiffre(text, code) {
  let i = 0;
  return text.replace(/[a-z]/gi, c => {
    const basis = c <= 'Z' ? 65 : 97;
    const schritt = Number(code[i++ % code.length]);
    return String.fromCharCode((c.charCodeAt(0) - basis + schritt) % 26 + basis);
  });
}

// Jeder Absatz beginnt den Code neu, damit der Brief genauso aussieht wie die einzelnen Fetzen.
const absaetze = () => brief.split(/\r?\n\s*\r?\n/);

// Startseite bei jedem Öffnen: Antippen öffnet das Geschenk.
function geschenk() {
  app.innerHTML = '<h1>Für Lea</h1><button class="geschenk" id="geschenk" aria-label="Geschenk öffnen"><i class="deckel"></i><i class="kiste"></i></button>';
  klick('geschenk', () => {
    const g = document.getElementById('geschenk');
    g.disabled = true;
    g.classList.add('auf');
    setTimeout(() => localStorage.getItem('intro') ? karte() : intro(0), 1000);
  });
}

const TITEL = '<h1 class="titel">Das Weihnachtsabenteuer<small>Der Brief</small></h1>';
// Sobald Piepsi vorkommt, erscheint Piepsis Kopf und redet.
const pip = text => /\bPiepsi\b/.test(text) ? '<div class="pip"><img src="pip-kopf.png" alt="Piepsi"><i></i></div>' : '';

function intro(i) {
  const gesehen = localStorage.getItem('intro');
  const letzte = i === geschichte.length - 1;
  app.innerHTML = navi(i > 0 || !!gesehen, !!gesehen) + '<div class="nr">Vorgeschichte · ' + (i + 1) + ' von ' + geschichte.length + '</div><div class="seite">' + TITEL + '<div class="text">' + pip(geschichte[i]) + geschichte[i].split('|').map(a => '<p class="story">' + a.trim() + '</p>').join('') + '</div>' +
    '<button class="main" id="weiter">' + (letzte ? (gesehen ? 'Zurück zur Karte' : 'Ich bin dabei') : 'Weiter') + '</button></div>';
  klick('zurueck', () => i > 0 ? intro(i - 1) : karte());
  klick('weiter', () => {
    if (!letzte) return intro(i + 1);
    localStorage.setItem('intro', '1');
    karte();
  });
}

// Gesammelte Fetzen: einer je fertigem Kapitel 1–4.
const gesammelt = () => absaetze().map((a, n) => kapitel.some(k => k.nr === String(n + 1) && fertig(k)));

// Der Brief unter den Kapiteln: gefundene Fetzen in Wichtelschrift, fehlende als leerer Platz.
function briefHtml() {
  const klar = localStorage.getItem('entschluesselt') === CODE + brief, da = gesammelt();
  const teile = absaetze().map((a, n) => da[n] ? '<div class="brief">' + (klar ? a : chiffre(a, CODE)) + '</div>' : '<div class="leer">Fetzen ' + (n + 1) + ' fehlt noch</div>').join('');
  return '<div class="card schatz" id="derbrief"><h2>✉ Der Brief</h2><div class="dim">' + da.filter(Boolean).length + ' von ' + da.length + ' Fetzen</div>' + teile +
    (klar ? (TEST ? '<button id="sperren">Wieder verschlüsseln (Test)</button>' : '') : '<button class="main" id="oeffnen">Entschlüsseln</button>') + '</div>';
}

// Fenster zum Entschlüsseln: erklärt die Wichtelschrift und fragt nach dem Code.
function briefSeite() {
  const fenster = document.createElement('div');
  fenster.id = 'fenster';
  fenster.innerHTML = '<div class="blatt"><h2 class="story">Wichtelschrift entschlüsseln</h2>' +
    '<p>Jede Ziffer des Codes sagt, um wie viele Stellen ein Buchstabe im Alphabet weitergerutscht ist. Zum Lesen zählst du wieder zurück: Mit der Ziffer 2 wird aus einem C ein A. Nach der letzten Ziffer beginnt der Code von vorn.</p>' +
    '<p class="dim">Der Code ist eine Zahl, die nur die Empfängerin kennt.</p>' +
    '<input id="code" inputmode="numeric" maxlength="' + CODE.length + '" placeholder="' + '·'.repeat(CODE.length) + '">' +
    '<button class="main" id="pruefen">Entschlüsseln</button><div class="dim" id="fehler"></div><button id="abbrechen">Abbrechen</button></div>';
  document.body.appendChild(fenster);
  klick('abbrechen', () => fenster.remove());
  klick('pruefen', () => {
    if (document.getElementById('code').value.trim() !== CODE) {
      document.getElementById('fehler').textContent = 'Das ist nicht die Zahl, die den Brief öffnet.';
      return;
    }
    localStorage.setItem('entschluesselt', CODE + brief);
    fenster.remove();
    karte();
    zeigen('derbrief');
  });
}

function karte() {
  const naechstes = kapitel.find(k => !fertig(k));
  const kmGesamt = kapitel.reduce((a, k) => a + zahl(k.km), 0);
  const kmOffen = kapitel.filter(k => !fertig(k)).reduce((a, k) => a + zahl(k.km), 0);
  const balken = '<div class="dim">Rätsel: ' + Math.max(0, fortschritt - stationen.length + echte()) + ' von ' + echte() + ' · Punkte: ' + punkte(0, fortschritt) + '</div>' +
    '<div class="bar"><i style="width:' + (Math.max(0, fortschritt - stationen.length + echte()) / echte() * 100) + '%"></i></div>' +
    '<div class="dim">Noch zu laufen: ca. ' + kmOffen.toFixed(1).replace('.', ',') + ' km</div>' +
    '<div class="bar"><i style="width:' + (kmOffen / kmGesamt * 100) + '%"></i></div>';
  let html = navi(false) + TITEL +
    '<div class="card done zeile"><h2>Die Geschichte</h2><button id="nochmal">Nochmal lesen</button></div>' +
    '<div class="weg">';
  kapitel.forEach(k => {
    const info = '<div class="dim">' + (k.nr === '0' ? 'Zum Üben' : 'ca. ' + k.minuten + ' min · ' + k.km + ' km') + '</div>';
    if (fertig(k)) {
      const von = startIndex(k), anzahl = stationenVon(k).length, p = punkte(von, von + anzahl);
      html += '<div class="punkt done"><div class="card zeile"><div><h2>' + k.titel + '</h2><div class="gold">' + (k.nr === '0' ? 'Bestanden' : sterne(p / (anzahl * PUNKTE)) + ' · ' + p + ' Punkte') + '</div></div>' + ansehen(k) + '</div></div>';
    } else if (k === naechstes) {
      html += '<div class="punkt jetzt"><div class="card zeile"><div><h2>Kapitel ' + k.nr + ': ' + k.titel + '</h2>' + info +
        '</div><button class="main" id="start">Starten</button></div></div>';
    } else if (TEST) {
      html += '<div class="punkt zu"><div class="card zeile"><div><h2>Kapitel ' + k.nr + ': ' + k.titel + '</h2>' + info + '</div>' + ansehen(k) + '</div></div>';
    } else {
      html += '<div class="punkt zu"><div class="card locked"><h2>Kapitel ' + k.nr + ': ???</h2>' + info + '</div></div>';
    }
  });
  html += '<div class="punkt ziel"><h2>Ziel: ???</h2></div></div>';
  const gesamt = punkte(0, fortschritt), max = echte() * PUNKTE;
  const schluss = naechstes ? '' : '<p class="story">' + ende + '</p><p class="sterne">' + sterne(gesamt / max) + '</p><p class="story">' + gesamt + ' von ' + max + ' Punkten</p>';
  app.innerHTML = html + briefHtml() + balken + schluss;
  app.querySelectorAll('[data-kapitel]').forEach(b => {
    b.onclick = () => {
      const i = startIndex(kapitel.find(k => k.nr === b.dataset.kapitel));
      if (TEST) ueberspringe(i);
      auftrag(i);
    };
  });

  klick('nochmal', () => intro(0));
  klick('oeffnen', briefSeite);
  klick('sperren', () => { localStorage.removeItem('entschluesselt'); karte(); zeigen('derbrief'); });
  klick('start', () => auftrag(fortschritt));
}

const ansehen = k => '<button data-kapitel="' + k.nr + '">Ansehen</button>';
// Nur Testmodus: alles vor Station i gilt als gelöst.
function ueberspringe(i) {
  fortschritt = Math.max(fortschritt, i);
  localStorage.setItem('fortschritt', fortschritt);
}
// Nach Station i: am Kapitelende die Ergebnisseite, sonst die nächste Station.
function weiterNach(i) {
  const k = kapitelVon(i);
  i === startIndex(k) + stationenVon(k).length - 1 ? ergebnis(k) : auftrag(i + 1);
}

// Kleines Popup, damit niemand aus Versehen das Rätsel sieht, bevor er am Ort ist.
function bestaetige(ja) {
  const fenster = document.createElement('div');
  fenster.id = 'fenster';
  fenster.innerHTML = '<div class="blatt"><h2 class="story">Bist du wirklich schon da?</h2><button class="main" id="ja">Ja, ich bin da!</button><button id="nein">Noch nicht</button></div>';
  document.body.appendChild(fenster);
  klick('nein', () => fenster.remove());
  klick('ja', () => { fenster.remove(); ja(); });
}

// Storytext vor jeder Frage. Nach hinten geht es mit ←, nach vorne nur mit "Weiter".
function auftrag(i, gewonnen) {
  const s = stationen[i], k = kapitelVon(i);
  // Gelöst oder gleicher Ort wie davor: keine Ortsfrage.
  const dort = i < fortschritt || (i > startIndex(k) && s.gps && s.gps === stationen[i - 1].gps);
  const kopf = i === startIndex(k) ? '<h1>Kapitel ' + k.nr + '</h1><h2 class="story">' + k.titel + '</h2>' : '';
  app.innerHTML = kopfzeile(i, !!s.wegtipp) + kopf + plus(gewonnen) + pip(s.story) + s.story.split('|').map(a => '<p class="story">' + a.trim() + '</p>').join('') + '<p class="story gold" id="tipptext"></p><button class="main" id="los">' + (dort ? 'Weiter' : 'Ort gefunden!') + '</button>';
  // Spalte "wegtipp": Hilfe, um den Ort zu finden. Kostet nur beim noch offenen Rätsel.
  const zeigeTipp = () => { document.getElementById('tipptext').textContent = (uebung(i) ? 'Tipp: ' : 'Tipp (−' + ABZUG.weg + ' Punkte): ') + s.wegtipp; };
  if (hilfen[i] && hilfen[i].weg) zeigeTipp();
  klick('tipp', () => { if (i === fortschritt) merke('weg'); zeigeTipp(); zeigen('tipptext'); });
  klick('zurueck', () => i > 0 ? frage(i - 1) : karte());
  if (i === fortschritt) klick('maps', () => merke('maps'));
  klick('los', () => dort ? frage(i) : bestaetige(() => frage(i)));
}

function ergebnis(k, gewonnen) {
  const von = startIndex(k), anzahl = stationenVon(k).length, p = punkte(von, von + anzahl);
  // Jedes Kapitel bringt einen Absatz aus brief.txt als Fetzen.
  const fetzen = absaetze()[k.nr - 1];
  // Spalte "danach" der letzten Station: Reaktion auf die Lösung.
  const danach = stationen[von + anzahl - 1].danach;
  app.innerHTML = navi() + '<h1>Kapitel ' + k.nr + ' gelöst</h1>' + pip(danach) + (danach ? '<p class="story">' + danach + '</p>' : '') + '<p class="story">Herzlichen Glückwunsch!</p>' + (k.nr === '0' ? '' : plus(gewonnen) + '<p class="sterne">' + sterne(p / (anzahl * PUNKTE)) + '</p>' +
    '<p class="story">' + p + ' von ' + anzahl * PUNKTE + ' Punkten</p>') + (fetzen ? '<p class="story">Du hast den ' + ['ersten', 'zweiten', 'dritten', 'vierten'][k.nr - 1] + ' Fetzen erhalten, noch in Wichtelschrift:</p><div class="brief">' + chiffre(fetzen, CODE) + '</div>' : '') + '<button class="main" id="zurKarte">Zur Karte</button>';
  klick('zurueck', () => frage(von + anzahl - 1));
  klick('zurKarte', karte);
}

// Freiwillige Zusatzaufgabe (Spalte "bonus"), nach der richtigen Antwort.
function bonusFrage(i, weiter) {
  const s = stationen[i];
  app.innerHTML = kopfzeile(i) + '<h2 class="story">Bonus-Quest</h2><p class="story">Hier kannst du noch Bonuspunkte sammeln. Akzeptierst du die Zusatzherausforderung?</p>' +
    '<button class="antwort" id="ja">Ja</button><button class="antwort" id="nein">Nein</button>';
  klick('zurueck', () => frage(i));
  klick('nein', weiter);
  klick('ja', () => {
    app.innerHTML = kopfzeile(i) + '<h2 class="story">Bonus-Quest</h2><p class="story">' + s.bonus + '</p><button class="main" id="erledigt">Erledigt</button>' +
      '<button class="antwort" id="aufgeben">Aufgeben (−' + ABZUG.aufgeben + ' Punkte)</button>';
    klick('zurueck', () => bonusFrage(i, weiter));
    klick('erledigt', () => { merke('bonus'); weiter(); });
    klick('aufgeben', () => { merke('aufgeben'); weiter(); });
  });
}

function frage(i) {
  const s = stationen[i];
  // Schon gelöst: nur nachlesen, ohne Punkteabzug.
  if (i < fortschritt) {
    app.innerHTML = kopfzeile(i) + '<h2 class="story">' + s.frage + '</h2><p class="story gold">✓ ' + s.antwort + '</p><button class="main" id="los">Weiter</button>';
    klick('zurueck', () => auftrag(i));
    klick('los', () => weiterNach(i));
    return;
  }
  const richtig = () => s.bonus ? bonusFrage(i, geloest) : geloest();
  // Erst hier zählt die Station: Wird die Seite beim Bonus neu geladen, kommt er wieder.
  const geloest = () => {
    const p = punkteFuer(i), k = kapitelVon(i);
    fortschritt++;
    localStorage.setItem('fortschritt', fortschritt);
    fertig(k) ? ergebnis(k, p) : auftrag(fortschritt, p);
  };
  const gleich = t => t.toLowerCase().replace(/\s/g, '') === s.antwort.toLowerCase().replace(/\s/g, '');
  const wahl = [s.a, s.b, s.c, s.d].filter(Boolean);
  const text = !wahl.length;
  const zahlen = /^\d+$/.test(s.antwort);
  const woerter = s.antwort.split(/\s+/);
  const einheit = zahlen ? (s.antwort.length === 1 ? ' Ziffer' : ' Ziffern') : ' Buchstaben';
  app.innerHTML = kopfzeile(i, !!s.hilfe) + pip(s.frage) + '<h2 class="story">' + s.frage + '</h2>' + (text
    ? '<div class="dim">' + woerter.map(w => w.length).join(' + ') + einheit + '</div><input id="eingabe" maxlength="' + s.antwort.length + '" placeholder="' + woerter.map(w => '_'.repeat(w.length)).join(' ') + '"' + (zahlen ? ' inputmode="numeric"' : '') + ' autocomplete="off" autocorrect="off">' +
      '<button class="main" id="pruefen">Prüfen</button><div class="dim" id="fehler"></div>'
    : wahl.map(t => '<button class="antwort">' + t + '</button>').join('')) + '<p class="story gold" id="tipptext"></p>';
  const zeigeTipp = () => { document.getElementById('tipptext').textContent = (uebung(i) ? 'Tipp: ' : 'Tipp (−' + ABZUG.tipp + ' Punkte): ') + s.hilfe; };
  if (hilfen[fortschritt] && hilfen[fortschritt].tipp) zeigeTipp();
  klick('tipp', () => { merke('tipp'); zeigeTipp(); zeigen('tipptext'); });
  klick('maps', () => merke('maps'));
  klick('zurueck', () => auftrag(i));
  if (text) {
    const pruefen = () => {
      if (gleich(document.getElementById('eingabe').value)) richtig();
      else document.getElementById('fehler').textContent = 'Leider nicht. Versuch es noch einmal.';
    };
    klick('pruefen', pruefen);
    document.getElementById('eingabe').onkeydown = e => { if (e.key === 'Enter') pruefen(); };
    return;
  }
  app.querySelectorAll('.antwort').forEach(b => {
    b.onclick = () => {
      if (gleich(b.textContent)) richtig();
      else b.disabled = true;
    };
  });
}

// inhalte.csv: Kapitel 0 = Vorgeschichte, "Ende" = Schlusstext, sonst eine Zeile pro Frage.
const laden = datei => fetch(datei).then(r => r.text());
Promise.all([laden('inhalte.csv'), laden('brief.txt')]).then(([inhalte, b]) => {
  brief = b.trim();
  csv(inhalte).forEach(z => {
    if (z.kapitel === '0' && !z.frage) return geschichte.push(z.story);
    if (z.kapitel === 'Ende') return ende = z.story;
    if (z.titel) {
      const [minuten, km] = WEGE[z.kapitel] || ['?', '0'];
      kapitel.push({ nr: z.kapitel, titel: z.titel, minuten, km });
    }
    stationen.push(z);
  });
  geschenk();
});
