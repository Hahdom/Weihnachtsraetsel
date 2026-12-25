// Die beiden Wichtelköpfe, die vom Rand hereinschauen.
const WICHTEL = {
  pip: {
    bild: 'pip-kopf.png', hoehe: 82, oben: [14, 32],
    saetze: ['Gugu gaga!', 'Dadada! Piepsi da!', 'Nam nam Plätzi!', 'Brrrr, blubb!', 'Ei ei ei!', 'Gaga. Bäuerchen!', 'Heia? Nein nein nein!', 'Mamaaa! Keks!'],
  },
  wichtel: {
    bild: 'wichtel-kopf.png', hoehe: 86, oben: [46, 62],
    saetze: ['Frohe Weihnachten!', 'Fröhliches Fest, Spurensucherin!', 'Ho ho ... halt, falscher Beruf.', 'Warst du auch brav? Ich frag nur für den Chef.', 'Ich hab schon zwölf Plätzchen gegessen. Nur zur Qualitätskontrolle.',
      'Kalte Nase? Dann läufst du richtig.', 'Rudi riecht übrigens nach nassem Teppich.', 'Lametta ist auch nur Weihnachtsspaghetti.', 'Ich würde ja suchen helfen, aber meine Pause geht bis Ostern.'],
  },
};

// Für den linken Rand geneigt, rechts wird gespiegelt.
function figur(wer) {
  const w = WICHTEL[wer];
  return '<svg class="figur" viewBox="6 0 92 100" aria-hidden="true"><g transform="rotate(16 52 50)"><image href="' + w.bild + '" x="12" y="4" width="80" height="' + w.hoehe + '"/>' +
    (wer === 'pip' ? '<ellipse class="mund" cx="42.5" cy="69" rx="6" ry="3" fill="#5a1a1e"/>' : '') + '</g></svg>';
}

// Schauen abwechselnd links oder rechts herein. Antippen: ein Satz in der Sprechblase.
Object.keys(WICHTEL).forEach((wer, n) => {
  const w = WICHTEL[wer];
  const knopf = document.createElement('button');
  knopf.className = 'lugt';
  knopf.setAttribute('aria-label', wer === 'pip' ? 'Piepsi' : 'Rätselwichtel');
  knopf.innerHTML = figur(wer) + '<span class="sprech"></span>';
  document.body.appendChild(knopf);
  let timer, satz = Math.floor(Math.random() * w.saetze.length);

  const weg = () => {
    knopf.classList.remove('da', 'redet');
    timer = setTimeout(da, 6000 + Math.random() * 9000);
  };
  const da = () => {
    // Seite und Höhe wechseln nur, solange der Wichtel unsichtbar ist.
    knopf.classList.add('sofort');
    knopf.classList.toggle('rechts', Math.random() < 0.5);
    knopf.style.top = w.oben[0] + Math.random() * (w.oben[1] - w.oben[0]) + '%';
    void knopf.offsetWidth;
    knopf.classList.remove('sofort');
    knopf.classList.add('da');
    timer = setTimeout(weg, 6000);
  };
  knopf.onclick = () => {
    clearTimeout(timer);
    knopf.querySelector('.sprech').textContent = w.saetze[satz++ % w.saetze.length];
    knopf.classList.remove('redet');
    void knopf.offsetWidth;
    knopf.classList.add('redet');
    timer = setTimeout(weg, 4000);
  };
  timer = setTimeout(da, 3000 + n * 7000);
});

// Der laufende Wichtel: antippen, er bleibt kurz stehen und erzählt einen schlechten Witz.
const WITZE = [
  'Was ist weiß und stört beim Essen? Eine Lawine.',
  'Was macht ein Keks unter einem Baum? Krümel.',
  'Wie nennt man ein helles Rentier? Blitzbirne.',
  'Treffen sich zwei Schneemänner. Sagt der eine: „Komisch, ich rieche Karotten.“',
  'Warum hat der Weihnachtsbaum keinen Hunger? Er hat schon Kugeln.',
  'Was sagt die große Kerze zur kleinen? „Ich geh heute aus.“',
];
const laeufer = document.getElementById('laeufer');
const witz = document.createElement('span');
witz.className = 'sprech witz';
document.body.appendChild(witz);
let witzNr = Math.floor(Math.random() * WITZE.length), weiter;

laeufer.onclick = () => {
  clearTimeout(weiter);
  laeufer.classList.add('steht');
  witz.textContent = WITZE[witzNr++ % WITZE.length];
  witz.classList.add('da');
  // Blase über dem Kopf, aber nie über den Bildschirmrand hinaus.
  const r = laeufer.getBoundingClientRect();
  witz.style.left = Math.max(8, Math.min(r.left, innerWidth - witz.offsetWidth - 8)) + 'px';
  weiter = setTimeout(() => {
    laeufer.classList.remove('steht');
    witz.classList.remove('da');
  }, 5000);
};
