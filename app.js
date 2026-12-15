// =====================================================
//  LOGIK DER WUNSCHLISTE
//  Diese Datei musst du normalerweise nicht anfassen.
// =====================================================


// ---------- 1. Speicher auswählen ----------
// Mit Supabase-Daten: gemeinsamer Speicher für alle.
// Ohne: Testmodus, gespeichert nur im eigenen Browser (localStorage).

// Unerwartete Fehler sichtbar machen, statt dass einfach alles leer bleibt
window.addEventListener("error", (e) => {
  zeigeHinweis("Technischer Fehler: " + e.message + (e.filename ? " (" + e.filename.split("/").pop() + ", Zeile " + e.lineno + ")" : ""), true);
});
window.addEventListener("unhandledrejection", (e) => {
  zeigeHinweis("Technischer Fehler: " + (e.reason && e.reason.message ? e.reason.message : e.reason), true);
});

// ---------- Familien-Code ----------
// Kommt einmal über den Link (…/#code=Fuchs) und wird dann im Browser gemerkt.
// Groß- und Kleinschreibung ist egal.
function familienCode() {
  const treffer = location.hash.match(/code=([^&]+)/);
  if (treffer) {
    lokalSchreiben("familienCode", decodeURIComponent(treffer[1]).trim().toLowerCase());
    // Code aus der Adresszeile entfernen, damit er nicht versehentlich mitgeteilt wird
    history.replaceState(null, "", location.pathname + location.search);
  }
  return lokalLesen("familienCode", "");
}

function codeAbfragen(meldung) {
  document.getElementById("code-bereich").hidden = false;
  document.getElementById("code-meldung").textContent = meldung;
  for (const sel of [".leiste", ".ich-bin-erklaerung", "#liste"]) {
    const el = document.querySelector(sel);
    if (el) el.hidden = true;
  }
  document.getElementById("code-eingabe").focus();
}

document.getElementById("code-formular").addEventListener("submit", (ereignis) => {
  ereignis.preventDefault();
  const eingabe = document.getElementById("code-eingabe").value.trim().toLowerCase();
  if (!eingabe) return;
  lokalSchreiben("familienCode", eingabe);
  location.reload();
});

let db = null;
if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_KEY === "undefined") {
  zeigeHinweis("einstellungen.js konnte nicht gelesen werden – bitte auf Tippfehler prüfen (z. B. fehlende Anführungszeichen).", true);
} else if (SUPABASE_URL && SUPABASE_KEY) {
  if (!window.supabase) {
    zeigeHinweis("Die Supabase-Bibliothek konnte nicht geladen werden. Besteht eine Internetverbindung? Blockiert ein Werbeblocker cdn.jsdelivr.net?", true);
  } else {
    try {
      // persistSession: false → diese Seite nutzt nie eine Anmeldung,
      // auch wenn du im selben Browser in der Verwaltung angemeldet bist
      const code = familienCode();
      db = window.supabase.createClient(SUPABASE_URL.trim(), SUPABASE_KEY.trim(), {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        // Der Familien-Code wird bei jeder Anfrage mitgeschickt und von der Datenbank geprüft
        global: { headers: code ? { "x-familien-code": encodeURIComponent(code) } : {} }
      });
    } catch (fehler) {
      zeigeHinweis("Die Supabase-Einstellungen stimmen nicht: " + fehler.message + " – die Project URL muss so aussehen: https://xxxx.supabase.co", true);
    }
  }
}
const nutztSupabase = db !== null;

// Hier merken wir uns, wer was reserviert hat: { "1": "Anna", "4": "Opa" }
let reservierungen = {};

function lokalLesen(schluessel, ersatz) {
  try {
    const wert = localStorage.getItem(schluessel);
    return wert === null ? ersatz : JSON.parse(wert);
  } catch {
    return ersatz;
  }
}

function lokalSchreiben(schluessel, wert) {
  try {
    localStorage.setItem(schluessel, JSON.stringify(wert));
  } catch {
    // Speichern nicht möglich (z. B. privates Fenster) – dann eben nicht
  }
}


// ---------- 2. Reservierungen laden, anlegen, aufheben ----------

async function reservierungenLaden() {
  await beitraegeLaden();
  if (!nutztSupabase) {
    reservierungen = lokalLesen("reservierungen", {});
    return;
  }
  const { data, error } = await db.from("reservierungen").select("wunsch_id, name");
  if (error) {
    zeigeHinweis("Die Reservierungen konnten nicht geladen werden: " + error.message, true);
    return;
  }
  reservierungen = {};
  for (const zeile of data) {
    reservierungen[zeile.wunsch_id] = zeile.name;
  }
}

// textBeiKonflikt: Meldung, falls der Wunsch schon vergeben ist
async function reservieren(id, name, textBeiKonflikt = "Schade – diesen Wunsch hat gerade jemand anderes reserviert.") {
  if (!nutztSupabase) {
    if (reservierungen[id]) {
      zeigeHinweis(textBeiKonflikt, true);
      return false;
    }
    reservierungen[id] = name;
    lokalSchreiben("reservierungen", reservierungen);
    return true;
  }
  const { error } = await db.from("reservierungen").insert({ wunsch_id: id, name: name });
  if (error) {
    // 23505 = Eintrag existiert schon → jemand war schneller
    const text = error.code === "23505"
      ? textBeiKonflikt
      : "Das Reservieren hat nicht geklappt: " + error.message;
    zeigeHinweis(text, true);
    return false;
  }
  return true;
}

// ---------- 2a. Wünsche laden ----------
// Die Wünsche kommen aus der Supabase-Tabelle „wuensche“ (gepflegt über admin.html).
// Ist die Tabelle noch leer oder gibt es sie nicht, gilt weiter wuensche.js.
// Mit Supabase kommen die Wünsche nur aus der Datenbank – nie aus einer öffentlichen Datei
let WUNSCHLISTE = (!nutztSupabase && typeof WUENSCHE !== "undefined") ? WUENSCHE : [];

function wunschAusZeile(z) {
  return {
    id: String(z.id),
    name: z.name,
    fuer: z.fuer || "",
    anlass: z.anlass || "",
    preis: z.preis === null || z.preis === undefined ? null : Number(z.preis),
    link: z.link || "",
    bild: z.bild || "",
    notiz: z.notiz || "",
    prio: Number(z.prio) || 2,
    sammelgeschenk: Boolean(z.sammelgeschenk),
    hinzugefuegt: z.erstellt_am || ""
  };
}

// Gibt true zurück, wenn die Liste aus Supabase übernommen wurde
async function wuenscheLaden() {
  if (!nutztSupabase) return false;
  const { data, error } = await db.from("wuensche").select("*")
    .order("position", { ascending: true }).order("erstellt_am", { ascending: true });
  if (error) {
    // Tabelle gibt es noch nicht → einfach bei wuensche.js bleiben
    const fehltNur = error.code === "42P01" || error.code === "PGRST205" || /does not exist|could not find/i.test(error.message);
    if (!fehltNur) zeigeHinweis("Die Wünsche konnten nicht geladen werden: " + error.message, true);
    return false;
  }
  if (!data || data.length === 0) {
    // Ohne gültigen Code liefert die Datenbank einfach nichts
    codeAbfragen(familienCode()
      ? "Der Familien-Code stimmt nicht. Bitte noch einmal eingeben."
      : "Diese Wunschliste ist nur für die Familie. Bitte gib den Familien-Code ein.");
    return false;
  }
  WUNSCHLISTE = data.map(wunschAusZeile);
  return true;
}


// ---------- 2b. Sammelgeschenke: Beiträge laden, anlegen, entfernen ----------
// Beiträge pro Wunsch: { "1": [ { id: "…", name: "Oma", betrag: 200 } ] }
let beitraege = {};

function beitraegeSortieren(zeilen) {
  beitraege = {};
  for (const z of zeilen) {
    (beitraege[z.wunsch_id] ||= []).push({ id: String(z.id), name: z.name, betrag: Number(z.betrag) });
  }
}

async function beitraegeLaden() {
  if (!nutztSupabase) {
    beitraegeSortieren(lokalLesen("beitraege", []));
    return;
  }
  const { data, error } = await db.from("beitraege").select("id, wunsch_id, name, betrag");
  if (error) {
    zeigeHinweis("Die Beiträge zu Sammelgeschenken konnten nicht geladen werden: " + error.message, true);
    return;
  }
  beitraegeSortieren(data);
}

async function beitragHinzufuegen(wunschId, name, betrag) {
  if (!nutztSupabase) {
    const alle = lokalLesen("beitraege", []);
    const id = String(Date.now()) + Math.random().toString(16).slice(2);
    alle.push({ id, wunsch_id: wunschId, name, betrag });
    lokalSchreiben("beitraege", alle);
    return id;
  }
  const { data, error } = await db.from("beitraege")
    .insert({ wunsch_id: wunschId, name: name, betrag: betrag })
    .select("id")
    .single();
  if (error) {
    zeigeHinweis("Der Beitrag konnte nicht gespeichert werden: " + error.message, true);
    return null;
  }
  return String(data.id);
}

async function beitragEntfernen(id) {
  if (!nutztSupabase) {
    lokalSchreiben("beitraege", lokalLesen("beitraege", []).filter(b => String(b.id) !== id));
    return true;
  }
  const { error } = await db.from("beitraege").delete().eq("id", id);
  if (error) {
    zeigeHinweis("Der Beitrag konnte nicht entfernt werden: " + error.message, true);
    return false;
  }
  return true;
}

// Beiträge, die in DIESEM Browser eingetragen wurden – nur die kann man hier wieder entfernen
function meineBeitraege() {
  return lokalLesen("meineBeitraege", []);
}
function meineBeitraegeSetzen(id, aktiv) {
  const liste = meineBeitraege().filter(x => x !== id);
  if (aktiv) liste.push(id);
  lokalSchreiben("meineBeitraege", liste);
}

function beitragsSumme(wunschId) {
  return (beitraege[wunschId] || []).reduce((summe, b) => summe + b.betrag, 0);
}

// Gilt ein Wunsch als vergeben? Normal: reserviert. Sammelgeschenk: Ziel erreicht.
function istVergeben(wunsch) {
  if (wunsch.sammelgeschenk) {
    return typeof wunsch.preis === "number" && wunsch.preis > 0 && beitragsSumme(wunsch.id) >= wunsch.preis;
  }
  return Boolean(reservierungen[wunsch.id]);
}


// Wünsche, bei denen DU eingetragen hast, wer sie dir schenkt.
// Wird nur in deinem Browser gemerkt, damit du deine eigenen Einträge
// sehen kannst, ohne die Überraschungen der anderen zu verraten.
function selbstEingetragen() {
  return lokalLesen("selbstEingetragen", []);
}
function selbstEingetragenSetzen(id, aktiv) {
  const liste = selbstEingetragen().filter(x => x !== id);
  if (aktiv) liste.push(id);
  lokalSchreiben("selbstEingetragen", liste);
}

async function freigeben(id) {
  if (!nutztSupabase) {
    delete reservierungen[id];
    lokalSchreiben("reservierungen", reservierungen);
    return true;
  }
  const { error } = await db.from("reservierungen").delete().eq("wunsch_id", id);
  if (error) {
    zeigeHinweis("Das Freigeben hat nicht geklappt: " + error.message, true);
    return false;
  }
  return true;
}


// ---------- 3. Hilfsfunktionen ----------

// Formatiert 34.99 als „34,99 €“ – inklusive Leerzeichen vor dem €
const preisFormat = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

function zeigeHinweis(text, istFehler = false) {
  const box = document.getElementById("hinweis");
  box.textContent = text;
  box.classList.toggle("fehler", istFehler);
  box.hidden = false;
}

// Baut ein HTML-Element. Wichtig: Texte setzen wir immer mit textContent,
// nie mit innerHTML – sonst könnte jemand über das Namensfeld Code einschleusen.
function element(tag, klasse, text) {
  const el = document.createElement(tag);
  if (klasse) el.className = klasse;
  if (text !== undefined) el.textContent = text;
  return el;
}

function auswahlFuellen(select, werte, alleText) {
  const bisher = select.value;
  select.innerHTML = "";
  if (alleText !== null) select.append(new Option(alleText, ""));
  for (const wert of werte) select.append(new Option(wert, wert));
  if ([...select.options].some(o => o.value === bisher)) select.value = bisher;
}

function eindeutig(feld) {
  return [...new Set(WUNSCHLISTE.map(w => w[feld]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "de"));
}


// ---------- 4. Bilder ----------

function platzhalterElement() {
  const platzhalter = element("div", "platzhalter", "🎁");
  platzhalter.setAttribute("aria-hidden", "true");
  return platzhalter;
}

function bildElement(url, name) {
  const bild = element("img");
  bild.alt = name;
  bild.loading = "lazy";
  // Lädt das Bild nicht, zeigen wir stattdessen das Geschenk-Symbol
  bild.addEventListener("error", () => bild.replaceWith(platzhalterElement()));
  bild.src = url;
  return bild;
}

// Holt das Vorschaubild eines Links über den Dienst Microlink –
// dasselbe Bild, das z. B. WhatsApp beim Teilen eines Links anzeigt.
// Ergebnisse merken wir uns 7 Tage im Browser, damit das kostenlose
// Kontingent (ca. 50 Abfragen pro Tag) nicht schnell aufgebraucht ist.
const VORSCHAU_GUELTIG_MS = 7 * 24 * 60 * 60 * 1000;

async function vorschauBildHolen(link) {
  if (typeof AUTO_VORSCHAU !== "undefined" && !AUTO_VORSCHAU) return "";

  const schluessel = "vorschau:" + link;
  const gemerkt = lokalLesen(schluessel, null);
  if (gemerkt && Date.now() - gemerkt.zeit < VORSCHAU_GUELTIG_MS) return gemerkt.url;

  try {
    const antwort = await fetch("https://api.microlink.io/?url=" + encodeURIComponent(link));
    if (antwort.status === 429) return ""; // Tageskontingent aufgebraucht – später nochmal
    const daten = await antwort.json();
    const url = (daten.status === "success" && daten.data && daten.data.image && daten.data.image.url) || "";
    lokalSchreiben(schluessel, { url: url, zeit: Date.now() });
    return url;
  } catch {
    return "";
  }
}


// ---------- 5. Eine Karte bauen ----------

function karteBauen(wunsch) {
  const ichBin = document.getElementById("ich-bin").value;
  const istMeinWunsch = ichBin !== "" && ichBin === wunsch.fuer;
  const reserviertVon = reservierungen[wunsch.id];

  const karte = element("article", "karte");
  if (istVergeben(wunsch) && !istMeinWunsch) karte.classList.add("ist-reserviert");

  // Bild, automatisches Vorschaubild oder Geschenk-Symbol
  if (wunsch.bild) {
    karte.append(bildElement(wunsch.bild, wunsch.name));
  } else {
    const platzhalter = platzhalterElement();
    karte.append(platzhalter);
    if (wunsch.link) {
      vorschauBildHolen(wunsch.link).then(url => {
        if (url && platzhalter.isConnected) {
          platzhalter.replaceWith(bildElement(url, wunsch.name));
        }
      });
    }
  }

  const inhalt = element("div", "inhalt");
  inhalt.append(element("p", "etiketten", `Für ${wunsch.fuer} · ${wunsch.anlass}`));
  inhalt.append(prioEtikettBauen(wunsch));
  if (wunsch.sammelgeschenk) inhalt.append(element("span", "etikett-sammel", "Sammelgeschenk – jeder Betrag hilft"));
  inhalt.append(element("h2", "", wunsch.name));
  // Preis nur anzeigen, wenn einer eingetragen ist
  if (typeof wunsch.preis === "number" && wunsch.preis > 0) {
    // „ca.“, weil sich Preise in Shops ändern können
    inhalt.append(element("p", "preis", "ca. " + preisFormat.format(wunsch.preis)));
  }
  // Optionale Notiz, z. B. „gerne auch gebraucht“
  if (wunsch.notiz) {
    inhalt.append(element("p", "notiz", wunsch.notiz));
  }
  const seit = hinzugefuegtText(wunsch);
  if (seit) inhalt.append(element("p", "seit", seit));

  if (wunsch.link) {
    const link = element("a", "link-shop", "Produkt ansehen ↗");
    link.href = wunsch.link;
    link.target = "_blank";
    link.rel = "noopener";
    inhalt.append(link);
  }

  const status = element("div", "status");

  if (wunsch.sammelgeschenk) {
    sammelStatusBauen(status, wunsch, istMeinWunsch);

  } else if (istMeinWunsch && reserviertVon && selbstEingetragen().includes(wunsch.id)) {
    // Eigener Wunsch, den du selbst für jemanden eingetragen hast
    status.append(element("p", "status-text reserviert", `✓ Du hast eingetragen: ${reserviertVon} schenkt dir das`));
    const knopf = element("button", "knopf-leise", "Eintrag aufheben");
    knopf.type = "button";
    knopf.addEventListener("click", async () => {
      if (!confirm(`Deinen Eintrag „${reserviertVon}“ wirklich aufheben?`)) return;
      knopf.disabled = true;
      if (await freigeben(wunsch.id)) {
        selbstEingetragenSetzen(wunsch.id, false);
        await neuAnzeigen(true);
      }
      knopf.disabled = false;
    });
    status.append(knopf);

  } else if (istMeinWunsch) {
    // Eigene Wünsche: Status bleibt geheim, aber du kannst Zusagen eintragen
    status.append(element("p", "status-text geheim", "Dein Wunsch – Status bleibt eine Überraschung 🤫"));
    const knopf = element("button", "knopf-leise", "Jemand hat zugesagt? Eintragen");
    knopf.type = "button";
    knopf.addEventListener("click", () => {
      status.innerHTML = "";
      status.append(reservierFormular(wunsch, true));
      status.querySelector("input").focus();
    });
    status.append(knopf);

  } else if (reserviertVon) {
    status.append(element("p", "status-text reserviert", `✓ Reserviert von ${reserviertVon}`));
    const knopf = element("button", "knopf-leise", "Reservierung aufheben");
    knopf.type = "button";
    knopf.addEventListener("click", async () => {
      if (!confirm(`Die Reservierung von ${reserviertVon} wirklich aufheben?`)) return;
      knopf.disabled = true;
      if (await freigeben(wunsch.id)) await neuAnzeigen(true);
      knopf.disabled = false;
    });
    status.append(knopf);

  } else {
    const knopf = element("button", "knopf", "Ich schenke das");
    knopf.type = "button";
    knopf.addEventListener("click", () => {
      status.innerHTML = "";
      status.append(reservierFormular(wunsch));
      status.querySelector("input").focus();
    });
    status.append(knopf);
  }

  inhalt.append(status);
  karte.append(inhalt);
  return karte;
}

// ---------- Sammelgeschenk: Anzeige ----------

function beitragZeile(beitrag, text) {
  const zeile = element("li", "beitrag");
  zeile.append(element("span", "", text));
  if (meineBeitraege().includes(beitrag.id)) {
    const knopf = element("button", "knopf-mini", "entfernen");
    knopf.type = "button";
    knopf.setAttribute("aria-label", `Beitrag von ${beitrag.name} entfernen`);
    knopf.addEventListener("click", async () => {
      if (!confirm(`Den Beitrag von ${beitrag.name} (${preisFormat.format(beitrag.betrag)}) wirklich entfernen?`)) return;
      knopf.disabled = true;
      if (await beitragEntfernen(beitrag.id)) {
        meineBeitraegeSetzen(beitrag.id, false);
        await neuAnzeigen(true);
      }
      knopf.disabled = false;
    });
    zeile.append(knopf);
  }
  return zeile;
}

function sammelStatusBauen(status, wunsch, istMeinWunsch) {
  const liste = beitraege[wunsch.id] || [];
  const summe = beitragsSumme(wunsch.id);
  const ziel = typeof wunsch.preis === "number" && wunsch.preis > 0 ? wunsch.preis : null;
  const offen = ziel ? Math.max(ziel - summe, 0) : null;

  if (istMeinWunsch) {
    // Eigener Wunsch: Stand bleibt geheim, nur selbst eingetragene Beiträge sind sichtbar
    status.append(element("p", "status-text geheim", "Sammelgeschenk – der Stand bleibt eine Überraschung 🤫"));
    const eigene = liste.filter(b => meineBeitraege().includes(b.id));
    if (eigene.length) {
      const ul = element("ul", "beitraege");
      for (const b of eigene) ul.append(beitragZeile(b, `Du hast eingetragen: ${b.name} – ${preisFormat.format(b.betrag)}`));
      status.append(ul);
    }
    const knopf = element("button", "knopf-leise", "Jemand hat zugesagt? Betrag eintragen");
    knopf.type = "button";
    knopf.addEventListener("click", () => {
      status.innerHTML = "";
      status.append(beitragFormular(wunsch, true, null));
      status.querySelector("input").focus();
    });
    status.append(knopf);
    return;
  }

  // Fortschrittsbalken
  status.append(element("p", "status-text sammel",
    ziel ? `${preisFormat.format(summe)} von ca. ${preisFormat.format(ziel)} zusammen`
         : `${preisFormat.format(summe)} zusammen`));
  if (ziel) {
    const balken = element("div", "balken");
    balken.setAttribute("role", "progressbar");
    balken.setAttribute("aria-valuemin", "0");
    balken.setAttribute("aria-valuemax", String(ziel));
    balken.setAttribute("aria-valuenow", String(Math.min(summe, ziel)));
    balken.setAttribute("aria-label", "Gesammelter Betrag");
    const fuellung = element("div", "balken-fuellung");
    fuellung.style.width = Math.min(100, (summe / ziel) * 100) + "%";
    balken.append(fuellung);
    status.append(balken);
  }

  if (liste.length) {
    const ul = element("ul", "beitraege");
    for (const b of liste) ul.append(beitragZeile(b, `${b.name}: ${preisFormat.format(b.betrag)}`));
    status.append(ul);
  }

  if (ziel && offen === 0) {
    status.append(element("p", "status-text reserviert", "✓ Ziel erreicht – danke an alle!"));
    return;
  }

  const knopf = element("button", "knopf", "Ich beteilige mich");
  knopf.type = "button";
  knopf.addEventListener("click", () => {
    status.innerHTML = "";
    status.append(beitragFormular(wunsch, false, offen));
    status.querySelector("input").focus();
  });
  status.append(knopf);
}

// Formular für einen Beitrag zu einem Sammelgeschenk
function beitragFormular(wunsch, fuerMich, offen) {
  const formular = element("form", "reservier-formular");

  const nameLabel = element("label", "", fuerMich ? "Wer beteiligt sich? (z. B. Oma)" : "Wer beteiligt sich?");
  const nameFeld = element("input");
  nameFeld.type = "text";
  nameFeld.required = true;
  nameFeld.maxLength = 40;
  if (!fuerMich) nameFeld.value = lokalLesen("meinName", "");
  nameLabel.append(nameFeld);

  const betragLabel = element("label", "", offen ? `Betrag in € (noch offen: ${preisFormat.format(offen)})` : "Betrag in €");
  const betragFeld = element("input");
  betragFeld.type = "text";
  betragFeld.inputMode = "decimal";
  betragFeld.required = true;
  betragFeld.placeholder = "z. B. 50";
  betragLabel.append(betragFeld);

  const bestaetigen = element("button", "knopf", "Eintragen");
  bestaetigen.type = "submit";
  const abbrechen = element("button", "knopf-leise", "Abbrechen");
  abbrechen.type = "button";
  abbrechen.addEventListener("click", () => anzeigen());

  formular.append(nameLabel, betragLabel, bestaetigen, abbrechen);

  formular.addEventListener("submit", async (ereignis) => {
    ereignis.preventDefault();
    const name = nameFeld.value.trim();
    // „50“, „50,5“ oder „50.50“ – alles wird als Zahl verstanden
    const betrag = Math.round(parseFloat(betragFeld.value.replace(/\s|€/g, "").replace(",", ".")) * 100) / 100;
    if (!name) return;
    if (!(betrag > 0) || betrag > 100000) {
      betragFeld.setCustomValidity("Bitte einen Betrag größer als 0 eingeben.");
      betragFeld.reportValidity();
      betragFeld.addEventListener("input", () => betragFeld.setCustomValidity(""), { once: true });
      return;
    }
    if (!fuerMich) lokalSchreiben("meinName", name);
    bestaetigen.disabled = true;
    const id = await beitragHinzufuegen(wunsch.id, name, betrag);
    if (id) meineBeitraegeSetzen(id, true);
    await neuAnzeigen(true);
  });

  return formular;
}


// fuerMich = true: Du trägst bei deinem eigenen Wunsch ein, wer ihn dir schenkt
function reservierFormular(wunsch, fuerMich = false) {
  const formular = element("form", "reservier-formular");

  const label = element("label", "", fuerMich ? "Wer schenkt dir das? (z. B. Oma)" : "Wer schenkt das?");
  const eingabe = element("input");
  eingabe.type = "text";
  eingabe.required = true;
  eingabe.maxLength = 40;
  if (!fuerMich) {
    eingabe.autocomplete = "given-name";
    eingabe.value = lokalLesen("meinName", "");
  }
  label.append(eingabe);

  const bestaetigen = element("button", "knopf", fuerMich ? "Eintragen" : "Reservieren");
  bestaetigen.type = "submit";
  const abbrechen = element("button", "knopf-leise", "Abbrechen");
  abbrechen.type = "button";
  abbrechen.addEventListener("click", () => anzeigen());

  formular.append(label, bestaetigen, abbrechen);

  formular.addEventListener("submit", async (ereignis) => {
    ereignis.preventDefault(); // verhindert, dass die Seite neu lädt
    const name = eingabe.value.trim();
    if (!name) return;
    bestaetigen.disabled = true;
    if (fuerMich) {
      const geklappt = await reservieren(wunsch.id, name,
        "Diesen Wunsch hat schon jemand anderes reserviert. Am besten sucht sich " + name + " etwas anderes aus.");
      if (geklappt) selbstEingetragenSetzen(wunsch.id, true);
    } else {
      lokalSchreiben("meinName", name);
      await reservieren(wunsch.id, name);
    }
    await neuAnzeigen(true);
  });

  return formular;
}


// ---------- Wichtigkeit und Sortierung ----------

// prio: 1 = Herzenswunsch, 2 = würde mich sehr freuen, 3 = nice to have
// anzahl = wie viele Fuchsköpfe auf der Karte erscheinen
const PRIORITAETEN = {
  1: { text: "Herzenswunsch",          anzahl: 3 },
  2: { text: "Würde mich sehr freuen", anzahl: 2 },
  3: { text: "Nice to have",           anzahl: 1 }
};

// Kleiner Fuchskopf als Bild (SVG) – fester Inhalt, daher hier unbedenklich
const FUCHS_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">' +
  '<polygon points="3,1.5 9.5,7.5 2.5,10" fill="#e8742c"/><polygon points="21,1.5 14.5,7.5 21.5,10" fill="#e8742c"/>' +
  '<polygon points="4,4.5 7.5,8 4,9" fill="#3b2a22"/><polygon points="20,4.5 16.5,8 20,9" fill="#3b2a22"/>' +
  '<polygon points="1.5,8 22.5,8 12,22.5" fill="#e8742c"/>' +
  '<polygon points="1.5,8 8,13.5 12,22.5" fill="#fff"/><polygon points="22.5,8 16,13.5 12,22.5" fill="#fff"/>' +
  '<ellipse cx="8.6" cy="11.2" rx="1.1" ry="1.4" fill="#2b1d16"/><ellipse cx="15.4" cy="11.2" rx="1.1" ry="1.4" fill="#2b1d16"/>' +
  '<ellipse cx="12" cy="20.6" rx="1.5" ry="1.2" fill="#2b1d16"/></svg>';

function prioEtikettBauen(wunsch) {
  const stufe = prioVon(wunsch);
  const prio = PRIORITAETEN[stufe];
  const etikett = element("span", "etikett-prio prio-" + stufe);
  const fuechse = element("span", "fuechse");
  fuechse.innerHTML = FUCHS_SVG.repeat(prio.anzahl);
  etikett.append(fuechse, element("span", "", prio.text));
  return etikett;
}

const datumFormat = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });

function hinzugefuegtText(wunsch) {
  if (!wunsch.hinzugefuegt) return "";
  const datum = new Date(wunsch.hinzugefuegt);
  return Number.isNaN(datum.getTime()) ? "" : "Auf der Liste seit " + datumFormat.format(datum);
}

// Ohne Angabe (oder mit ungültiger) gilt die mittlere Stufe
function prioVon(wunsch) {
  return [1, 2, 3].includes(wunsch.prio) ? wunsch.prio : 2;
}

function preisVon(wunsch) {
  return typeof wunsch.preis === "number" && wunsch.preis > 0 ? wunsch.preis : null;
}

function sortieren(liste, art) {
  const position = new Map(WUNSCHLISTE.map((w, i) => [w, i]));
  const nachListe = (a, b) => position.get(a) - position.get(b);

  if (art === "liste") return liste.sort(nachListe);

  if (art === "neueste") {
    const zeit = w => (w.hinzugefuegt ? new Date(w.hinzugefuegt).getTime() : 0) || 0;
    return liste.sort((a, b) => zeit(b) - zeit(a) || nachListe(a, b));
  }

  if (art === "preis-auf" || art === "preis-ab") {
    const richtung = art === "preis-auf" ? 1 : -1;
    return liste.sort((a, b) => {
      const pa = preisVon(a), pb = preisVon(b);
      if (pa === null && pb === null) return nachListe(a, b);
      if (pa === null) return 1;   // Wünsche ohne Preis immer ans Ende
      if (pb === null) return -1;
      return (pa - pb) * richtung || nachListe(a, b);
    });
  }

  // Standard: nach Wichtigkeit, innerhalb einer Stufe in Listen-Reihenfolge
  return liste.sort((a, b) => prioVon(a) - prioVon(b) || nachListe(a, b));
}


// ---------- 6. Liste anzeigen und filtern ----------

function anzeigen() {
  const person = document.getElementById("filter-person").value;
  const anlass = document.getElementById("filter-anlass").value;
  const status = document.getElementById("filter-status").value;
  const ichBin = document.getElementById("ich-bin").value;

  const liste = document.getElementById("liste");
  liste.innerHTML = "";

  const gefiltert = WUNSCHLISTE.filter(w => {
    if (person && w.fuer !== person) return false;
    if (anlass && w.anlass !== anlass) return false;
    const istMein = ichBin !== "" && ichBin === w.fuer;
    if (status !== "alle" && !istMein) {
      const reserviert = istVergeben(w);
      if (status === "frei" && reserviert) return false;
      if (status === "reserviert" && !reserviert) return false;
    }
    return true;
  });

  sortieren(gefiltert, document.getElementById("sortierung").value);

  if (gefiltert.length === 0) {
    liste.append(element("p", "leer", "Keine Wünsche passen zu diesem Filter."));
    return;
  }
  for (const wunsch of gefiltert) liste.append(karteBauen(wunsch));
}

async function neuAnzeigen(vorherLaden = false) {
  if (vorherLaden) await reservierungenLaden();
  anzeigen();
}


// ---------- 7. Start ----------

function auswahlenAktualisieren() {
  auswahlFuellen(document.getElementById("filter-person"), eindeutig("fuer"), "Alle");
  auswahlFuellen(document.getElementById("filter-anlass"), eindeutig("anlass"), "Alle");

  const ichBinAuswahl = document.getElementById("ich-bin");
  const bisher = ichBinAuswahl.value || lokalLesen("ichBin", "");
  ichBinAuswahl.innerHTML = "";
  ichBinAuswahl.append(new Option("– niemand von der Liste –", ""));
  for (const person of eindeutig("fuer")) ichBinAuswahl.append(new Option(person, person));
  if ([...ichBinAuswahl.options].some(o => o.value === bisher)) ichBinAuswahl.value = bisher;
}

async function start() {
  auswahlenAktualisieren();
  const ichBinAuswahl = document.getElementById("ich-bin");

  for (const id of ["filter-person", "filter-anlass", "filter-status"]) {
    document.getElementById(id).addEventListener("change", anzeigen);
  }

  // Sortierung merken, damit sie beim nächsten Besuch gleich bleibt
  const sortierAuswahl = document.getElementById("sortierung");
  const gemerkteSortierung = lokalLesen("sortierung", "prio");
  if ([...sortierAuswahl.options].some(o => o.value === gemerkteSortierung)) sortierAuswahl.value = gemerkteSortierung;
  sortierAuswahl.addEventListener("change", () => {
    lokalSchreiben("sortierung", sortierAuswahl.value);
    anzeigen();
  });
  ichBinAuswahl.addEventListener("change", () => {
    lokalSchreiben("ichBin", ichBinAuswahl.value);
    anzeigen();
  });

  const hinweisBox = document.getElementById("hinweis");
  if (!nutztSupabase && hinweisBox.hidden) {
    zeigeHinweis("Testmodus: Reservierungen werden nur in diesem Browser gespeichert. Für die gemeinsame Liste Supabase in einstellungen.js eintragen.");
  }

  if (!nutztSupabase) {
    anzeigen();
  } else if (!(await wuenscheLaden())) {
    return; // kein gültiger Code oder Fehler – Hinweis wird schon angezeigt
  } else {
    auswahlenAktualisieren();
  }
  await neuAnzeigen(true);

  // Wer die Seite länger offen hat, bekommt neue Reservierungen trotzdem mit
  window.addEventListener("focus", () => neuAnzeigen(true));
  setInterval(() => neuAnzeigen(true), 60000);
}

start();
