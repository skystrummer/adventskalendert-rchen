// script.js – das Verhalten des Spiels «Wo sind Sancho & Pepe?»

// ===== Einstellungen =====

const ZEIT_PRO_AUFGABE = 6;   // Sekunden, bis die Katze davonhuscht
const BILD_BREITE = 1019;      // Grösse des Kartenbilds in Pixeln
const BILD_HOEHE = 2560;
const KATZEN_GROESSE = 22;     // so gross ist ein Katzenkopf auf der Karte

// Alle Verstecke auf der Karte (Position im Bild, in Pixeln)
const verstecke = [
  { name: "Eisenbahnwagen in Lappland", x: 672, y: 346, breite: 41, hoehe: 24 },
  { name: "Tipi in Lappland",           x: 620, y: 690, breite: 50, hoehe: 60 },
  { name: "Vorratshütte",               x: 642, y: 800, breite: 22, hoehe: 28 },
  { name: "Tanne in Västerbotten",      x: 568, y: 833, breite: 24, hoehe: 42 },
  { name: "Dorf in Ångermanland",       x: 540, y: 987, breite: 52, hoehe: 38 },
  { name: "Häuser am See in Jämtland",  x: 367, y: 1040, breite: 49, hoehe: 40 },
  { name: "Baum in Härjedalen",         x: 277, y: 1110, breite: 21, hoehe: 42 },
  { name: "Laubbaum in Hälsingland",    x: 522, y: 1205, breite: 20, hoehe: 18 },
  { name: "Roter Turm in Dalarna",      x: 410, y: 1427, breite: 28, hoehe: 32 },
  { name: "Fabrik in Värmland",         x: 285, y: 1552, breite: 40, hoehe: 20 },
  { name: "Weisses Haus in Värmland",   x: 244, y: 1597, breite: 24, hoehe: 22 },
  { name: "Dom von Uppsala",            x: 622, y: 1507, breite: 28, hoehe: 60 },
  { name: "Kirche in Västmanland",      x: 507, y: 1582, breite: 20, hoehe: 43 },
  { name: "Schloss in Stockholm",       x: 597, y: 1642, breite: 83, hoehe: 33 },
  { name: "Tannen in Södermanland",     x: 467, y: 1730, breite: 25, hoehe: 35 },
  { name: "Haus in Göteborg",           x: 82,  y: 1887, breite: 40, hoehe: 40 },
  { name: "Gelbes Haus in Småland",     x: 297, y: 1932, breite: 30, hoehe: 26 },
  { name: "Häuser in Småland",          x: 342, y: 2040, breite: 42, hoehe: 32 },
  { name: "Tanne in Blekinge",          x: 445, y: 2092, breite: 27, hoehe: 40 },
  { name: "Schloss in Skåne",           x: 290, y: 2250, breite: 35, hoehe: 35 }
];

// Die beiden Katzen. versteck = Nummer in der Liste oben
const katzen = [
  { name: "Sancho", farbe: "#b08a5e", versteck: 0, gefunden: false, bild: null, chip: "chipSancho" },
  { name: "Pepe",   farbe: "#8c8170", versteck: 0, gefunden: false, bild: null, chip: "chipPepe" }
];


// ===== Elemente aus index.html holen =====

const karte = document.getElementById("karte");
const welt = document.getElementById("welt");
const rechnenFenster = document.getElementById("rechnen");
const aufgabeText = document.getElementById("aufgabe");
const antwortFeld = document.getElementById("antwort");
const meldung = document.getElementById("meldung");
const zeitbalken = document.getElementById("zeitbalken");
const nachricht = document.getElementById("nachricht");
const startseite = document.getElementById("startseite");
const gewonnenSeite = document.getElementById("gewonnen");


// ===== Zustand des Spiels =====

let spielLaeuft = false;
let startZeit = 0;
let aktuellesVersteck = -1;    // auf welches Versteck wurde geklickt?
let richtigeAntwort = 0;
let aufgabeOffen = false;      // läuft gerade eine Rechnung?
let benutzteAufgaben = [];     // damit keine Rechnung zweimal kommt
let aufgabenUhr = null;        // Timer für die Rechenzeit
let huschUhr = null;           // Timer für das zufällige Huschen


// =====================================================
// Teil 1: Karte bewegen und zoomen (wie Google Maps)
// =====================================================

let zoom = 1;
let verschiebungX = 0;
let verschiebungY = 0;

// Kleinster Zoom: die ganze Karte passt ins Fenster
function kleinsterZoom() {
  return Math.min(karte.clientWidth / BILD_BREITE, karte.clientHeight / BILD_HOEHE);
}

// Karte nicht aus dem Fenster schieben lassen
function begrenzeVerschiebung() {
  const breite = BILD_BREITE * zoom;
  const hoehe = BILD_HOEHE * zoom;

  if (breite <= karte.clientWidth) {
    verschiebungX = (karte.clientWidth - breite) / 2;   // in die Mitte
  } else {
    verschiebungX = Math.min(0, Math.max(karte.clientWidth - breite, verschiebungX));
  }

  if (hoehe <= karte.clientHeight) {
    verschiebungY = (karte.clientHeight - hoehe) / 2;
  } else {
    verschiebungY = Math.min(0, Math.max(karte.clientHeight - hoehe, verschiebungY));
  }
}

function zeichneKarte() {
  begrenzeVerschiebung();
  welt.style.transform = "translate(" + verschiebungX + "px, " + verschiebungY + "px) scale(" + zoom + ")";
}

// Zoomen um einen Punkt herum (dort, wo die Maus ist)
function zoomeUm(neuerZoom, punktX, punktY) {
  neuerZoom = Math.min(5, Math.max(kleinsterZoom(), neuerZoom));
  verschiebungX = punktX - (punktX - verschiebungX) * (neuerZoom / zoom);
  verschiebungY = punktY - (punktY - verschiebungY) * (neuerZoom / zoom);
  zoom = neuerZoom;
  zeichneKarte();
}

function zeigeGanzeKarte() {
  zoom = kleinsterZoom();
  zeichneKarte();
}

// Mausrad
karte.addEventListener("wheel", function (ereignis) {
  ereignis.preventDefault();
  const rand = karte.getBoundingClientRect();
  const faktor = ereignis.deltaY < 0 ? 1.15 : 1 / 1.15;
  zoomeUm(zoom * faktor, ereignis.clientX - rand.left, ereignis.clientY - rand.top);
}, { passive: false });

// Knöpfe + − ⌂
document.getElementById("plus").addEventListener("click", function () {
  zoomeUm(zoom * 1.5, karte.clientWidth / 2, karte.clientHeight / 2);
});
document.getElementById("minus").addEventListener("click", function () {
  zoomeUm(zoom / 1.5, karte.clientWidth / 2, karte.clientHeight / 2);
});
document.getElementById("ganz").addEventListener("click", zeigeGanzeKarte);

// Ziehen mit Maus oder Finger. Mit zwei Fingern wird gezoomt.
const finger = new Map();   // welche Finger berühren gerade den Bildschirm?
let letzterAbstand = 0;
let wurdeGezogen = false;   // damit Ziehen nicht als Klick zählt
let startPunkt = { x: 0, y: 0 };

karte.addEventListener("pointerdown", function (ereignis) {
  if (ereignis.target.closest(".steuerung, .rechnen")) return;
  finger.set(ereignis.pointerId, { x: ereignis.clientX, y: ereignis.clientY });
  wurdeGezogen = false;
  // Hier hat das Berühren angefangen (zum Unterscheiden: Tippen oder Ziehen?)
  startPunkt = { x: ereignis.clientX, y: ereignis.clientY };
  karte.classList.add("zieht");
});

window.addEventListener("pointermove", function (ereignis) {
  if (!finger.has(ereignis.pointerId)) return;
  const vorher = finger.get(ereignis.pointerId);
  finger.set(ereignis.pointerId, { x: ereignis.clientX, y: ereignis.clientY });

  if (finger.size === 1) {
    // Ein Finger / Maus: verschieben
    const dx = ereignis.clientX - vorher.x;
    const dy = ereignis.clientY - vorher.y;
    // Erst ab 10 Pixel Bewegung ist es Ziehen – ein Finger zittert beim Tippen immer etwas
    const weg = Math.hypot(ereignis.clientX - startPunkt.x, ereignis.clientY - startPunkt.y);
    if (weg > 10) wurdeGezogen = true;
    verschiebungX = verschiebungX + dx;
    verschiebungY = verschiebungY + dy;
    zeichneKarte();
  } else if (finger.size === 2) {
    // Zwei Finger: Abstand vergleichen und zoomen
    const punkte = Array.from(finger.values());
    const a = punkte[0];
    const b = punkte[1];
    const abstand = Math.hypot(a.x - b.x, a.y - b.y);
    const rand = karte.getBoundingClientRect();
    if (letzterAbstand > 0) {
      zoomeUm(zoom * abstand / letzterAbstand, (a.x + b.x) / 2 - rand.left, (a.y + b.y) / 2 - rand.top);
    }
    letzterAbstand = abstand;
    wurdeGezogen = true;
  }
});

function fingerLosgelassen(ereignis) {
  finger.delete(ereignis.pointerId);
  letzterAbstand = 0;
  if (finger.size === 0) karte.classList.remove("zieht");
}
window.addEventListener("pointerup", fingerLosgelassen);
window.addEventListener("pointercancel", fingerLosgelassen);
window.addEventListener("resize", zeichneKarte);


// =====================================================
// Teil 2: Verstecke und Katzen auf die Karte setzen
// =====================================================

// Für jedes Versteck ein Stück der Karte "ausschneiden".
// Es zeigt genau den gleichen Bildausschnitt – darum sieht man es erst,
// wenn es beim Drüberfahren wackelt.
function baueVerstecke() {
  verstecke.forEach(function (versteck, nummer) {
    const knopf = document.createElement("button");
    knopf.className = "versteck";
    knopf.title = versteck.name;
    knopf.style.left = versteck.x + "px";
    knopf.style.top = versteck.y + "px";
    knopf.style.width = versteck.breite + "px";
    knopf.style.height = versteck.hoehe + "px";
    knopf.style.backgroundPosition = (-versteck.x) + "px " + (-versteck.y) + "px";

    knopf.addEventListener("click", function () {
      if (wurdeGezogen) return;   // war ein Ziehen, kein Klick
      oeffneRechnen(nummer);
    });

    welt.appendChild(knopf);
  });
}

// Für jede Katze ein kleines Katzenkopf-Bild erstellen
function baueKatzen() {
  katzen.forEach(function (katze) {
    const bild = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    bild.setAttribute("viewBox", "0 0 40 40");
    bild.setAttribute("class", "katze");
    bild.innerHTML = '<use href="#katzenkopf" fill="' + katze.farbe + '"/>';
    welt.appendChild(bild);
    katze.bild = bild;
  });
}

// Katze rechts neben das Versteck setzen, so dass sie hervorguckt
function setzeKatzeInsVersteck(katze, nummer) {
  const versteck = verstecke[nummer];
  katze.versteck = nummer;
  // 38 % vom Kopf sind abgeschnitten (siehe style.css) – genau dort ist die Kante
  katze.bild.style.left = (versteck.x + versteck.breite - KATZEN_GROESSE * 0.38) + "px";
  katze.bild.style.top = (versteck.y + versteck.hoehe - KATZEN_GROESSE + 1) + "px";
}

// Ein zufälliges Versteck finden, in dem noch keine Katze sitzt
function freiesVersteck() {
  const frei = [];
  for (let nummer = 0; nummer < verstecke.length; nummer++) {
    const besetzt = katzen.some(function (katze) { return katze.versteck === nummer; });
    if (!besetzt) frei.push(nummer);
  }
  return frei[Math.floor(Math.random() * frei.length)];
}

// Welche noch nicht gefundene Katze sitzt in diesem Versteck? (oder null)
function katzeImVersteck(nummer) {
  const katze = katzen.find(function (k) { return k.versteck === nummer && !k.gefunden; });
  return katze || null;
}


// =====================================================
// Teil 3: Katzen huschen davon
// =====================================================

// Katze wechselt das Versteck und rennt dabei über den Bildschirm
function katzeHuschtWeg(katze, text) {
  setzeKatzeInsVersteck(katze, freiesVersteck());
  zeigeHuschendeKatze(katze);
  zeigeNachricht(text);
}

// Eine rennende Katze über das Kartenfenster laufen lassen
function zeigeHuschendeKatze(katze) {
  const rennerin = document.createElement("div");
  rennerin.className = "huschende-katze";
  // zufällig nach links oder rechts, auf zufälliger Höhe
  if (Math.random() < 0.5) rennerin.classList.add("nach-links");
  rennerin.style.top = (15 + Math.random() * 65) + "%";
  rennerin.innerHTML = '<svg viewBox="0 -2 56 34"><use href="#katzeRennt" fill="' + katze.farbe + '"/></svg>';
  karte.appendChild(rennerin);

  // Nach dem Rennen wieder entfernen
  rennerin.addEventListener("animationend", function (ereignis) {
    if (ereignis.target === rennerin) rennerin.remove();
  });
}

// Ab und zu wechselt eine Katze von selbst das Versteck
function planeNaechstesHuschen() {
  clearTimeout(huschUhr);
  const wartezeit = 20000 + Math.random() * 15000;   // 20 bis 35 Sekunden
  huschUhr = setTimeout(function () {
    const nochVersteckt = katzen.filter(function (k) { return !k.gefunden; });
    if (spielLaeuft && !aufgabeOffen && nochVersteckt.length > 0) {
      const katze = nochVersteckt[Math.floor(Math.random() * nochVersteckt.length)];
      katzeHuschtWeg(katze, "Psst! " + katze.name + " hat das Versteck gewechselt 🐾");
    }
    if (spielLaeuft) planeNaechstesHuschen();
  }, wartezeit);
}

// Kurze Nachricht oben einblenden
let nachrichtUhr = null;
function zeigeNachricht(text) {
  nachricht.textContent = text;
  nachricht.classList.add("sichtbar");
  clearTimeout(nachrichtUhr);
  nachrichtUhr = setTimeout(function () {
    nachricht.classList.remove("sichtbar");
  }, 3000);
}


// =====================================================
// Teil 4: Kopfrechnen
// =====================================================

// Neue zweistellige Rechnung, die es noch nicht gab
function neueAufgabe() {
  let text;
  let ergebnis;
  do {
    if (Math.random() < 0.5) {
      // Plus: zwei zweistellige Zahlen
      const a = zufallsZahl(11, 69);
      const b = zufallsZahl(11, 49);
      text = a + " + " + b;
      ergebnis = a + b;
    } else {
      // Minus: Ergebnis bleibt positiv
      const a = zufallsZahl(35, 99);
      const b = zufallsZahl(11, a - 12);
      text = a + " − " + b;
      ergebnis = a - b;
    }
  } while (benutzteAufgaben.includes(text));

  benutzteAufgaben.push(text);
  aufgabeText.textContent = text + " = ?";
  richtigeAntwort = ergebnis;
}

// Ganze Zufallszahl von min bis max (beide mit dabei)
function zufallsZahl(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function oeffneRechnen(nummer) {
  if (!spielLaeuft || aufgabeOffen) return;

  aktuellesVersteck = nummer;
  aufgabeOffen = true;
  neueAufgabe();
  antwortFeld.value = "";
  meldung.textContent = "";
  rechnenFenster.classList.add("offen");

  // Zeitbalken neu starten
  zeitbalken.classList.remove("laeuft");
  void zeitbalken.offsetWidth;   // Trick: Browser "vergisst" die alte Animation
  zeitbalken.firstElementChild.style.animationDuration = ZEIT_PRO_AUFGABE + "s";
  zeitbalken.classList.add("laeuft");

  clearTimeout(aufgabenUhr);
  aufgabenUhr = setTimeout(zeitAbgelaufen, ZEIT_PRO_AUFGABE * 1000);
  antwortFeld.focus();
}

function pruefeAntwort() {
  if (!aufgabeOffen || antwortFeld.value === "") return;
  beendeAufgabe();

  const katze = katzeImVersteck(aktuellesVersteck);
  const richtig = Number(antwortFeld.value) === richtigeAntwort;

  if (richtig && katze) {
    // Gefunden!
    meldung.textContent = "Gefunden: " + katze.name + "! 😻";
    katzeGefunden(katze);
  } else if (richtig) {
    meldung.textContent = "Richtig – aber hier ist niemand.";
    schliesseRechnenSpaeter();
  } else {
    // Falsch -> alle Katzen wechseln sofort ihr Versteck
    meldung.textContent = "Leider falsch – richtig wäre " + richtigeAntwort + ".";
    alleKatzenHuschenWeg();
    schliesseRechnenSpaeter();
  }
}

// Alle Katzen, die noch nicht gefunden sind, rennen sofort in ein neues Versteck
function alleKatzenHuschenWeg() {
  katzen.forEach(function (katze) {
    if (!katze.gefunden) {
      setzeKatzeInsVersteck(katze, freiesVersteck());
      zeigeHuschendeKatze(katze);
    }
  });
  zeigeNachricht("Oh nein! Die Katzen haben ihr Versteck gewechselt 🐾");
}

function zeitAbgelaufen() {
  beendeAufgabe();
  const katze = katzeImVersteck(aktuellesVersteck);
  if (katze) {
    meldung.textContent = "Zu langsam! Da huscht jemand davon …";
    schliesseRechnenSpaeter(function () {
      katzeHuschtWeg(katze, katze.name + " ist in ein neues Versteck gerannt!");
    });
  } else {
    meldung.textContent = "Zu langsam! (" + richtigeAntwort + ")";
    schliesseRechnenSpaeter();
  }
}

// Uhr und Zeitbalken anhalten
function beendeAufgabe() {
  aufgabeOffen = false;
  clearTimeout(aufgabenUhr);
  zeitbalken.classList.remove("laeuft");
}

// Fenster nach kurzer Zeit schliessen, danach evtl. noch etwas tun
function schliesseRechnenSpaeter(danach) {
  setTimeout(function () {
    rechnenFenster.classList.remove("offen");
    if (danach) danach();
  }, 1500);
}

document.getElementById("pruefen").addEventListener("click", pruefeAntwort);
antwortFeld.addEventListener("keydown", function (ereignis) {
  if (ereignis.key === "Enter") pruefeAntwort();
});


// =====================================================
// Teil 5: Gefunden, Start und Gewonnen
// =====================================================

function katzeGefunden(katze) {
  katze.gefunden = true;
  katze.bild.classList.add("gefunden");
  document.getElementById(katze.chip).classList.add("gefunden");

  const alleGefunden = katzen.every(function (k) { return k.gefunden; });
  schliesseRechnenSpaeter(function () {
    // Gefundene Katze verschwindet von der Karte und macht ihr Versteck frei
    katze.bild.style.display = "none";
    katze.versteck = -1;
    if (alleGefunden) zeigeGewonnen();
  });
}

function starteSpiel() {
  // Alles zurücksetzen
  benutzteAufgaben = [];
  katzen.forEach(function (katze) {
    katze.gefunden = false;
    katze.versteck = -1;
    katze.bild.classList.remove("gefunden");
    katze.bild.style.display = "";   // wieder sichtbar machen
    document.getElementById(katze.chip).classList.remove("gefunden");
  });
  // Jede Katze in ein eigenes, zufälliges Versteck
  katzen.forEach(function (katze) {
    setzeKatzeInsVersteck(katze, freiesVersteck());
  });

  startseite.classList.add("versteckt");
  gewonnenSeite.classList.add("versteckt");
  zeigeGanzeKarte();
  spielLaeuft = true;
  startZeit = Date.now();
  planeNaechstesHuschen();
}

function zeigeGewonnen() {
  spielLaeuft = false;
  clearTimeout(huschUhr);

  const sekunden = Math.round((Date.now() - startZeit) / 1000);
  const minuten = Math.floor(sekunden / 60);
  document.getElementById("gewonnenText").textContent =
    "Du hast " + minuten + " Min " + (sekunden % 60) + " s gebraucht.";

  // Kurz warten, damit man die hüpfende Katze noch sieht
  setTimeout(function () {
    gewonnenSeite.classList.remove("versteckt");
  }, 800);
}

document.getElementById("losKnopf").addEventListener("click", starteSpiel);
document.getElementById("nochmalKnopf").addEventListener("click", starteSpiel);


// ===== Ein bisschen Schnee =====
function lasseEsSchneien() {
  for (let i = 0; i < 30; i++) {
    const flocke = document.createElement("div");
    flocke.className = "flocke";
    flocke.textContent = "❄";
    flocke.style.left = Math.random() * 100 + "%";
    flocke.style.fontSize = 8 + Math.random() * 10 + "px";
    flocke.style.animationDuration = 6 + Math.random() * 8 + "s";
    flocke.style.animationDelay = -Math.random() * 14 + "s";
    karte.appendChild(flocke);
  }
}


// ===== Los geht's: Karte vorbereiten, Startseite ist schon sichtbar =====
baueKatzen();
baueVerstecke();
lasseEsSchneien();
zeigeGanzeKarte();
