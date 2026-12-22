// Leichtes Schneetreiben auf einer Zeichenfläche hinter der App.
const leinwand = document.getElementById('schnee');
const pinsel = leinwand.getContext('2d');
let breite, hoehe;
const flocken = [];

function anpassen() {
  breite = leinwand.width = window.innerWidth;
  hoehe = leinwand.height = window.innerHeight;
}
anpassen();
window.addEventListener('resize', anpassen);

for (let i = 0; i < 45; i++) {
  flocken.push({ x: Math.random() * breite, y: Math.random() * hoehe, r: 1 + Math.random() * 2.5, v: 0.3 + Math.random() * 0.8, p: Math.random() * 6 });
}

function schneien() {
  pinsel.clearRect(0, 0, breite, hoehe);
  pinsel.fillStyle = 'rgba(255,255,255,0.8)';
  flocken.forEach(f => {
    f.y += f.v;
    f.p += 0.01;
    f.x += Math.sin(f.p) * 0.4;
    if (f.y > hoehe) { f.y = -5; f.x = Math.random() * breite; }
    pinsel.beginPath();
    pinsel.arc(f.x, f.y, f.r, 0, 7);
    pinsel.fill();
  });
  requestAnimationFrame(schneien);
}

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) schneien();
