// Die beiden Wichtelköpfe, die vom Rand hereinschauen.
const WICHTEL = {
  pip: {
    bild: 'pip-kopf.png', hoehe: 82, oben: [14, 32],
    saetze: ['Gugu gaga!', 'Dadada! Pip da!', 'Nam nam Plätzi!', 'Brrrr, blubb!', 'Ei ei ei!', 'Gaga. Bäuerchen!', 'Heia? Nein nein nein!', 'Mamaaa! Keks!'],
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
  knopf.setAttribute('aria-label', wer === 'pip' ? 'Pip' : 'Rätselwichtel');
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
