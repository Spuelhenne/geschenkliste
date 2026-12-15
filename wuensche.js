// =====================================================
//  DEINE WUNSCHLISTE – nur diese Datei musst du pflegen
// =====================================================
//
// Jeder Wunsch steht in geschweiften Klammern { … }.
// Zwischen zwei Wünschen steht ein Komma.
//
//  id      – eindeutige Nummer, die sich NIE ändern darf
//            (daran hängt die Reservierung). Einfach hochzählen.
//  name    – Name des Produkts
//  fuer    – für wen der Wunsch ist
//  anlass  – z. B. "Weihnachten" oder "Geburtstag"
//  preis   – mit PUNKT statt Komma, ohne €-Zeichen (34.99)
//            oder null, wenn kein Preis angezeigt werden soll
//  link    – Link zum Produkt im Shop ("" = kein Link-Knopf)
//  bild    – Link zu einem Produktbild, oder "" für ein Geschenk-Symbol
//            (Bildlink im Shop: Rechtsklick aufs Bild → „Bildadresse kopieren“)
//  notiz   – optional, z. B. "gerne auch gebraucht"
//  sammelgeschenk – optional: true = mehrere Leute können Beträge beisteuern.
//            Dann ist „preis“ das Sammelziel (z. B. 800).

const WUENSCHE = [
  {
    id: "1",
    name: "Midea Split-Klimaanlage PortaSplit",
    fuer: "Miri", anlass: "Weihnachten",
    preis: 800, // TODO: Sammelziel prüfen – 800 € war dein Beispiel
    sammelgeschenk: true,
    link: "https://www.obi.de/p/2191158911022/midea-split-klimaanlage-portasplit-cool-mobil-weissgrau",
    bild: ""
  },
  {
    id: "2",
    name: "Premium Mandoline Gemüsehobel",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    link: "https://www.amazon.de/dp/B0GFGBZP7W",
    bild: ""
  },
  {
    id: "3",
    name: "Moulinex Perfect Mix+ LM811D10 Standmixer, 1200 W, Edelstahl",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    link: "https://www.amazon.de/dp/B075FVTYKK",
    bild: "https://m.media-amazon.com/images/I/61ClaF2SPaL._AC_SL1500_.jpg",
    notiz: "Gerne auch gebraucht"
  },
  {
    id: "4",
    name: "Fanttik F2 Master Mini Akku-Multifunktionswerkzeug, NeoPulse Motor",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    link: "https://www.amazon.de/dp/B0DN1GBTDG",
    bild: "https://m.media-amazon.com/images/I/612dh2Q94YL._AC_SL1500_.jpg"
  },
  {
    id: "5",
    name: "Gutschein für die Claudius Therme Köln",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    link: "https://www.claudius-therme.de/",
    bild: "https://www.wunschzettel.de/api/gift/125a9ecb-622b-4eae-b6e1-36d474940c0e/image/8b7736f9-dca3-4656-a8b0-b2087e99c4ad/63930774218,367004.jpg"
  },
  {
    id: "6",
    name: "SonTiy Duschsystem Regendusche",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    link: "https://www.amazon.de/dp/B0FG2RKHX2",
    bild: ""
  },
  {
    id: "7",
    name: "Vegan durch den Tag: 101 unserer Lieblingsrezepte von früh bis spät",
    fuer: "Miri", anlass: "Weihnachten", preis: 32.00,
    link: "https://www.thalia.de/shop/home/artikeldetails/A1064020909",
    bild: "https://images.thalia.media/00/-/1a343a71d65045a8bd1bdea463133583/vegan-durch-den-tag-101-unserer-lieblingsrezepte-von-frueh-bis-spaet-gebundene-ausgabe-zucker-jagdwurst.jpeg"
  },
  {
    id: "8",
    name: "Waveshare ESP32-S3-Touch-AMOLED-1.75 Rundbildschirm-Entwicklungsplatine (ohne Gehäuse)",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    link: "", // TODO: Link fehlt auch auf Wunschzettel.de
    bild: ""
  },
  {
    id: "9",
    name: "400 mAh 602030 Lithiumbatterie, MX1.25 Anschluss",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    link: "", // TODO: Link fehlt auch auf Wunschzettel.de
    bild: ""
  },
  {
    id: "10",
    name: "Großer Teller CONNECT PLATE 255 mm MONSTERA LEAF, 4er-Set",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    // ACHTUNG: Dieser Link führt laut Adresse zu einer „Club Bowl“ (Schale), nicht zum Teller – bitte prüfen
    link: "https://koziol-shop.de/products/schale-club-bowl-701?variant=54962513674616",
    bild: ""
  },
  {
    id: "11",
    name: "Tickets – UNSER BLAUER PLANET III – Live in Concert 2027",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    link: "", // TODO: Link fehlt auch auf Wunschzettel.de
    bild: "https://www.wunschzettel.de/api/gift/125a9ecb-622b-4eae-b6e1-36d474940c0e/image/38a28293-e3b6-4216-bb46-8fef401a69dd/63930774218,367004.jpg"
  },
  {
    id: "12",
    name: "Creolenkette „Etesian“",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    link: "https://www.etsy.com/de/listing/786432039/creolenkette-etesian-minimalistisches",
    bild: "https://www.wunschzettel.de/api/gift/125a9ecb-622b-4eae-b6e1-36d474940c0e/image/3da12c3b-74dc-4bb2-af68-d37ee1388ed1/63930774218,367004.jpg"
  },
  {
    id: "13",
    name: "WM aquatec SIPA-80 Silberpad zur automatischen Wasserkonservierung",
    fuer: "Miri", anlass: "Weihnachten", preis: 34.31,
    link: "https://www.amazon.de/dp/B01MTEIBTS",
    bild: "https://m.media-amazon.com/images/I/41M5LQ9z8pL._SL500_.jpg"
  },
  {
    id: "14",
    name: "Katadyn BeFree Wasserfilter 1,0 L – Transparent",
    fuer: "Miri", anlass: "Weihnachten", preis: 34.99,
    link: "https://sportfits.de/produkte/katadyn-befree-filter-1.0l-transparent",
    bild: "https://www.wunschzettel.de/api/gift/125a9ecb-622b-4eae-b6e1-36d474940c0e/image/3bbbe90f-0627-44f2-85b0-6c57940aa258/63930774218,367004.jpg"
  },
  {
    id: "15",
    name: "Aprikosen in Zartbitterschokolade, 500 g",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    link: "https://www.korodrogerie.de/aprikosen-in-zartbitterschokolade-500-g",
    bild: ""
  },
  {
    id: "16",
    name: "ANKER 3-Port USB-Solarladegerät 24 W",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    link: "https://www.mediamarkt.de/de/product/_anker-3-port-usb-solarladegerat-24-watt-2837652.html",
    bild: ""
  },
  {
    id: "17",
    name: "UQUIP Betty – Isomatte 100 × 200 × 15 cm",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    link: "https://www.bergfreunde.de/uquip-betty-isomatte/",
    bild: "https://www.wunschzettel.de/api/gift/125a9ecb-622b-4eae-b6e1-36d474940c0e/image/f234ff40-6177-4011-b0d9-9f296d427b78/63930774218,367004.jpg"
  },
  {
    id: "18",
    name: "Audible-Gutschein",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    link: "https://www.audible.de/mk/g/geschenke-center",
    bild: ""
  },
  {
    id: "19",
    name: "Verstellbarer Edelstahl-Ring (Fuchs)",
    fuer: "Miri", anlass: "Weihnachten", preis: null,
    link: "https://www.cosmicmoonlight.com/p/verstellbarer-edelstahl-ring-edelstahlfarben-fuchs",
    bild: "https://www.wunschzettel.de/api/gift/125a9ecb-622b-4eae-b6e1-36d474940c0e/image/72e37329-48af-4b86-afcf-37d4b90b9f92/63930858859,533005.jpg"
  },

  // Vorlage für den nächsten Wunsch – Schrägstriche am Zeilenanfang entfernen:
  // {
  //   id: "20",
  //   name: "",
  //   fuer: "Miri", anlass: "Weihnachten", preis: null,
  //   link: "",
  //   bild: ""
  // },
];
