// =====================================================
//  EINSTELLUNGEN
// =====================================================
//
// Solange die beiden Supabase-Werte leer sind, läuft die Seite im TESTMODUS:
// Reservierungen werden nur in deinem eigenen Browser gespeichert.
//
// Sobald du Supabase eingerichtet hast, trägst du hier
// die Project URL und den Publishable/anon Key ein.
// Dann sehen alle dieselben Reservierungen.

const SUPABASE_URL = "https://ndpjkcntwrkghywagguz.supabase.co";
const SUPABASE_KEY = "sb_publishable_tJtZiAjL2h7gEmWsIOIVag_QHXw4vHw";

// Automatische Vorschaubilder:
// Hat ein Wunsch kein eigenes Bild, versucht die Seite, das Vorschaubild
// aus dem Produktlink zu holen (über den kostenlosen Dienst microlink.io).
// Klappt bei vielen Shops, bei Amazon oft nicht.
// false = ausschalten (dann erfährt Microlink auch nichts von deinen Links).

const AUTO_VORSCHAU = true;
