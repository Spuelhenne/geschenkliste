// =====================================================
//  VERWALTUNG DER WÜNSCHE (admin.html)
//  Nur angemeldet nutzbar – Supabase prüft das zusätzlich
//  über die Zugriffsregeln der Tabelle „wuensche“.
// =====================================================

const PRIO_TEXT = { 1: "🧡🧡🧡 Herzenswunsch", 2: "🧡🧡🤍 Würde mich sehr freuen", 3: "🧡🤍🤍 Nice to have" };
const datumFormat = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });

// Datum als JJJJ-MM-TT in deutscher Zeit (für das Datumsfeld)
function alsDatumsfeld(wert) {
  const d = wert ? new Date(wert) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

let db = null;
let wuensche = [];        // aktuelle Liste aus Supabase
let bearbeiteId = null;   // id des Wunsches, der gerade bearbeitet wird

const $ = (id) => document.getElementById(id);


// ---------- Hilfsfunktionen ----------

function zeigeHinweis(text, istFehler = false) {
  const box = $("hinweis");
  box.textContent = text;
  box.classList.toggle("fehler", istFehler);
  box.hidden = false;
  if (!istFehler) setTimeout(() => { if (box.textContent === text) box.hidden = true; }, 4000);
}

function versteckeHinweis() {
  $("hinweis").hidden = true;
}

function element(tag, klasse, text) {
  const el = document.createElement(tag);
  if (klasse) el.className = klasse;
  if (text !== undefined) el.textContent = text;
  return el;
}

// „34,99“, „34.99“, „34,99 €“ → 34.99 ; leer → null ; ungültig → NaN
function preisLesen(text) {
  const sauber = text.replace(/\s|€/g, "").replace(",", ".");
  if (sauber === "") return null;
  const zahl = Number(sauber);
  return zahl > 0 ? Math.round(zahl * 100) / 100 : NaN;
}

function istGueltigeAdresse(text) {
  if (!text) return true;
  try {
    const url = new URL(text);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}


// ---------- Start: Verbindung und Anmeldung ----------

function start() {
  if (typeof SUPABASE_URL === "undefined" || !SUPABASE_URL || !SUPABASE_KEY) {
    zeigeHinweis("Bitte zuerst Supabase in einstellungen.js eintragen – ohne Supabase gibt es keine Verwaltung.", true);
    return;
  }
  if (!window.supabase) {
    zeigeHinweis("Die Supabase-Bibliothek konnte nicht geladen werden. Besteht eine Internetverbindung?", true);
    return;
  }
  try {
    db = window.supabase.createClient(SUPABASE_URL.trim(), SUPABASE_KEY.trim());
  } catch (fehler) {
    zeigeHinweis("Die Supabase-Einstellungen stimmen nicht: " + fehler.message, true);
    return;
  }

  $("anmelde-formular").addEventListener("submit", anmelden);
  $("abmelden").addEventListener("click", abmelden);
  $("wunsch-formular").addEventListener("submit", speichern);
  $("f-abbrechen").addEventListener("click", formularLeeren);
  $("f-bild").addEventListener("input", bildVorschauZeigen);
  $("import-knopf").addEventListener("click", importieren);

  db.auth.getSession().then(({ data }) => {
    if (data.session) angemeldet();
    else $("bereich-anmeldung").hidden = false;
  });
}

async function anmelden(ereignis) {
  ereignis.preventDefault();
  const knopf = ereignis.submitter;
  if (knopf) knopf.disabled = true;
  const { error } = await db.auth.signInWithPassword({
    email: $("anmelde-email").value.trim(),
    password: $("anmelde-passwort").value
  });
  if (knopf) knopf.disabled = false;
  $("anmelde-passwort").value = "";
  if (error) {
    zeigeHinweis("Anmeldung fehlgeschlagen: E-Mail oder Passwort stimmen nicht.", true);
    return;
  }
  versteckeHinweis();
  angemeldet();
}

async function abmelden() {
  await db.auth.signOut();
  location.reload();
}

async function angemeldet() {
  $("f-datum").value = alsDatumsfeld();
  $("bereich-anmeldung").hidden = true;
  $("bereich-verwaltung").hidden = false;
  $("abmelden").hidden = false;
  await laden();
}


// ---------- Laden und Anzeigen ----------

async function laden() {
  const { data, error } = await db.from("wuensche").select("*")
    .order("position", { ascending: true }).order("erstellt_am", { ascending: true });
  if (error) {
    zeigeHinweis("Die Wünsche konnten nicht geladen werden: " + error.message + " – wurde das SQL für die Tabelle „wuensche“ ausgeführt?", true);
    return;
  }
  wuensche = data;
  listeZeigen();
  vorschlaegeFuellen();
  importAnbieten();
}

function listeZeigen() {
  const liste = $("wunschliste");
  liste.innerHTML = "";
  $("anzahl").textContent = `(${wuensche.length})`;

  if (wuensche.length === 0) {
    liste.append(element("li", "leise", "Noch keine Wünsche – leg oben den ersten an."));
    return;
  }

  wuensche.forEach((w, index) => {
    const zeile = element("li");
    if (w.id === bearbeiteId) zeile.classList.add("wird-bearbeitet");

    if (w.bild) {
      const bild = element("img", "mini-bild");
      bild.src = w.bild;
      bild.alt = "";
      bild.addEventListener("error", () => bild.replaceWith(element("div", "mini-bild", "🎁")));
      zeile.append(bild);
    } else {
      zeile.append(element("div", "mini-bild", "🎁"));
    }

    const text = element("div");
    text.append(element("div", "eintrag-name", w.name));
    const teile = [
      "Für " + w.fuer,
      w.anlass,
      PRIO_TEXT[w.prio] || PRIO_TEXT[2],
      w.erstellt_am ? "seit " + datumFormat.format(new Date(w.erstellt_am)) : "",
      w.preis ? (w.sammelgeschenk ? "Sammelziel " : "") + euro.format(w.preis) : (w.sammelgeschenk ? "Sammelgeschenk" : "")
    ].filter(Boolean);
    text.append(element("div", "eintrag-info", teile.join(" · ")));
    zeile.append(text);

    const knoepfe = element("div", "eintrag-knoepfe");
    const hoch = knopf("↑", "Nach oben", () => verschieben(index, -1));
    hoch.disabled = index === 0;
    const runter = knopf("↓", "Nach unten", () => verschieben(index, 1));
    runter.disabled = index === wuensche.length - 1;
    knoepfe.append(
      hoch,
      runter,
      knopf("Bearbeiten", "Bearbeiten", () => bearbeiten(w)),
      knopf("Löschen", "Löschen", () => loeschen(w), "loeschen")
    );
    zeile.append(knoepfe);
    liste.append(zeile);
  });
}

function knopf(text, beschriftung, aktion, klasse) {
  const k = element("button", klasse || "", text);
  k.type = "button";
  k.setAttribute("aria-label", beschriftung);
  k.title = beschriftung;
  k.addEventListener("click", aktion);
  return k;
}

function vorschlaegeFuellen() {
  const fuellen = (id, feld) => {
    const liste = $(id);
    liste.innerHTML = "";
    for (const wert of [...new Set(wuensche.map(w => w[feld]).filter(Boolean))]) liste.append(new Option(wert));
  };
  fuellen("liste-personen", "fuer");
  fuellen("liste-anlaesse", "anlass");
}

function bildVorschauZeigen() {
  const url = $("f-bild").value.trim();
  const vorschau = $("f-bild-vorschau");
  if (url && istGueltigeAdresse(url)) {
    vorschau.src = url;
    vorschau.hidden = false;
    vorschau.onerror = () => { vorschau.hidden = true; };
  } else {
    vorschau.hidden = true;
  }
}


// ---------- Anlegen und Bearbeiten ----------

function formularLeeren() {
  bearbeiteId = null;
  $("wunsch-formular").reset();
  $("f-prio").value = "2";
  $("f-datum").value = alsDatumsfeld();
  $("formular-titel").textContent = "Neuer Wunsch";
  $("f-speichern").textContent = "Wunsch hinzufügen";
  $("f-abbrechen").hidden = true;
  bildVorschauZeigen();
  listeZeigen();
}

function bearbeiten(w) {
  bearbeiteId = w.id;
  $("f-name").value = w.name || "";
  $("f-link").value = w.link || "";
  $("f-bild").value = w.bild || "";
  $("f-fuer").value = w.fuer || "";
  $("f-anlass").value = w.anlass || "";
  $("f-preis").value = w.preis ? String(w.preis).replace(".", ",") : "";
  $("f-prio").value = String(w.prio || 2);
  $("f-notiz").value = w.notiz || "";
  $("f-sammel").checked = Boolean(w.sammelgeschenk);
  $("f-datum").value = alsDatumsfeld(w.erstellt_am);
  $("formular-titel").textContent = "Wunsch bearbeiten";
  $("f-speichern").textContent = "Änderungen speichern";
  $("f-abbrechen").hidden = false;
  bildVorschauZeigen();
  listeZeigen();
  $("wunsch-formular").scrollIntoView({ behavior: "smooth", block: "start" });
  $("f-name").focus({ preventScroll: true });
}

async function speichern(ereignis) {
  ereignis.preventDefault();
  versteckeHinweis();

  const preis = preisLesen($("f-preis").value);
  const link = $("f-link").value.trim();
  const bild = $("f-bild").value.trim();

  if (Number.isNaN(preis)) return zeigeHinweis("Der Preis ist keine gültige Zahl, z. B. 34,99.", true);
  if (!istGueltigeAdresse(link)) return zeigeHinweis("Der Link muss mit https:// beginnen.", true);
  if (!istGueltigeAdresse(bild)) return zeigeHinweis("Die Bildadresse muss mit https:// beginnen.", true);
  if ($("f-sammel").checked && !preis) return zeigeHinweis("Für ein Sammelgeschenk brauchst du einen Preis – das ist das Sammelziel.", true);

  const daten = {
    name: $("f-name").value.trim(),
    link: link,
    bild: bild,
    fuer: $("f-fuer").value.trim(),
    anlass: $("f-anlass").value.trim(),
    preis: preis,
    prio: Number($("f-prio").value),
    notiz: $("f-notiz").value.trim(),
    sammelgeschenk: $("f-sammel").checked
  };

  // Datum: mittags deutscher Zeit speichern, damit es nicht über Mitternacht rutscht
  const datum = $("f-datum").value;
  if (datum) daten.erstellt_am = new Date(datum + "T12:00:00").toISOString();
  else if (!bearbeiteId) daten.erstellt_am = new Date().toISOString();

  const knopfSpeichern = $("f-speichern");
  knopfSpeichern.disabled = true;

  let fehler;
  if (bearbeiteId) {
    ({ error: fehler } = await db.from("wuensche").update(daten).eq("id", bearbeiteId));
  } else {
    daten.position = wuensche.length ? Math.max(...wuensche.map(w => w.position || 0)) + 1 : 1;
    ({ error: fehler } = await db.from("wuensche").insert(daten));
  }

  knopfSpeichern.disabled = false;
  if (fehler) {
    zeigeHinweis("Speichern hat nicht geklappt: " + fehler.message, true);
    return;
  }
  zeigeHinweis(bearbeiteId ? "Änderungen gespeichert ✓" : "Wunsch hinzugefügt ✓");
  formularLeeren();
  await laden();
}


// ---------- Löschen und Reihenfolge ----------

async function loeschen(w) {
  if (!confirm(`„${w.name}“ wirklich löschen?\nReservierungen und Beiträge zu diesem Wunsch werden ebenfalls gelöscht.`)) return;
  // Erst Reservierungen und Beiträge, dann den Wunsch selbst
  await db.from("reservierungen").delete().eq("wunsch_id", w.id);
  await db.from("beitraege").delete().eq("wunsch_id", w.id);
  const { error } = await db.from("wuensche").delete().eq("id", w.id);
  if (error) {
    zeigeHinweis("Löschen hat nicht geklappt: " + error.message, true);
    return;
  }
  if (bearbeiteId === w.id) formularLeeren();
  zeigeHinweis("Wunsch gelöscht.");
  await laden();
}

async function verschieben(index, richtung) {
  const ziel = index + richtung;
  if (ziel < 0 || ziel >= wuensche.length) return;
  const neu = [...wuensche];
  [neu[index], neu[ziel]] = [neu[ziel], neu[index]];
  // Positionen fortlaufend neu vergeben, nur geänderte speichern
  const aenderungen = [];
  neu.forEach((w, i) => {
    if (w.position !== i + 1) aenderungen.push(db.from("wuensche").update({ position: i + 1 }).eq("id", w.id));
  });
  const ergebnisse = await Promise.all(aenderungen);
  const fehler = ergebnisse.find(e => e.error);
  if (fehler) zeigeHinweis("Verschieben hat nicht geklappt: " + fehler.error.message, true);
  await laden();
}


// ---------- Einmalige Übernahme aus wuensche.js ----------

function importAnbieten() {
  const alte = typeof WUENSCHE !== "undefined" ? WUENSCHE : [];
  const kasten = $("import-kasten");
  if (wuensche.length === 0 && alte.length > 0) {
    $("import-text").textContent =
      `In deiner Datei wuensche.js stehen ${alte.length} Wünsche. Sollen sie in die Datenbank übernommen werden? ` +
      `Bereits gemachte Reservierungen bleiben erhalten, weil die Nummern (ids) gleich bleiben.`;
    kasten.hidden = false;
  } else {
    kasten.hidden = true;
  }
}

async function importieren() {
  const alte = typeof WUENSCHE !== "undefined" ? WUENSCHE : [];
  const zeilen = alte.map((w, i) => ({
    id: String(w.id),
    name: w.name,
    fuer: w.fuer || "",
    anlass: w.anlass || "",
    preis: typeof w.preis === "number" && w.preis > 0 ? w.preis : null,
    link: w.link || "",
    bild: w.bild || "",
    notiz: w.notiz || "",
    prio: [1, 2, 3].includes(w.prio) ? w.prio : 2,
    sammelgeschenk: Boolean(w.sammelgeschenk),
    position: i + 1
  }));
  $("import-knopf").disabled = true;
  const { error } = await db.from("wuensche").insert(zeilen);
  $("import-knopf").disabled = false;
  if (error) {
    zeigeHinweis("Übernahme hat nicht geklappt: " + error.message, true);
    return;
  }
  zeigeHinweis(`${zeilen.length} Wünsche übernommen ✓`);
  await laden();
}


start();
