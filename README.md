# Matveckan

Planerar familjens middagar måndag till fredag, gör inköpslistan och räknar med veckans erbjudanden på ICA Kvantum Färjestaden, Coop Brofästet och Maxi Kalmar. Fem middagar åt gången, högst fem ingredienser per rätt.

## Kom igång

1. **Databas.** Skapa ett gratis projekt på supabase.com. Öppna SQL Editor, klistra in hela `databas.sql` och kör. Familjekoden visas i resultatet. Spara den, men lägg den inte i repot.
2. **Koppla.** Kopiera projektets URL och den publika nyckeln (anon eller publishable) från Supabase till `js/config.js`. Använd aldrig `service_role`.
3. **Publicera.** I repot: Settings > Pages > Source: **GitHub Actions**. Kör sedan flödet Matveckan under fliken Actions.
4. **Mobilerna.** Öppna sidan, tryck på inställningar och skriv in familjekoden. Kopiera länken till familjen och välj "Lägg till på hemskärmen" i båda mobilerna.

Utan steg 1 och 2 fungerar appen, men varje mobil har sin egen plan.

## Priser

`hamta/` läser butikernas egna erbjudandesidor varje morgon och sparar i `data/erbjudanden.json`. Bara erbjudanden som hämtats under veckan som visas räknas. Övriga priser är uppskattningar i `js/data.js` och lika för alla butiker, så jämförelsen mellan butikerna bygger på erbjudandena. Ändra `p` när ni ser vad något kostar på riktigt.

Om en sida inte går att läsa visas en varning i Actions, och appen räknar med uppskattade priser.

## Ändra rätter

Rätterna finns i `js/data.js`. Mängderna gäller 4 portioner.

## Testa

`cd hamta && npm install && npm test`. Starta sidan lokalt med `python3 -m http.server`.
