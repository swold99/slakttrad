# Regler för agenter i det här repot

Det här är Simons släktträd, publicerat med GitHub Pages på
https://swold99.github.io/slakttrad/. Repot är **publikt**. Allt som pushas
kan läsas av vem som helst och finns kvar i git-historiken.

Reglerna nedan är Simons beslut. Ändra inte på dem utan att fråga honom först.

## Integritet: vad som får vara publikt

| Grupp | Publikt (`data.js`) | Privat (`privat/familj.js`) |
|---|---|---|
| Avlidna | Allt: namn, datum, orter, yrke, dödsorsak, källor | – |
| Levande | Släktskapsetikett + **födelseår** (om känt) | Namn, exakta datum, orter |

- **Levande personer** har `"private":true` i `data.js`. `name` är en etikett
  sedd från Simon: "Pappa", "Mamma", "Mormor", "Morbror", "Kusin", "Halvbror",
  "Faster", "Morbrors partner", "Mormors storasyster", "Mammas halvsyster" osv.
- **Födelseåret (`born`) ska finnas publikt för alla levande när det är känt.**
  Ta inte bort det. Saknas året visas personen utan årtal. Gissa aldrig ett år.
- **Undantag:** utgångspersonen heter `"Simon"` publikt (namnet står redan i
  sidans titel).
- **Avlidna visas med namn.** Gör inte en avliden person anonym igen. Det gäller
  till exempel farfar Rolf, morfar Bjørn och Miriam (Bjørns mor).
- Namn på levande, exakta datum, bostadsorter och adresser får **aldrig** stå i
  `data.js`, `app.js`, `index.html`, commit-meddelanden eller andra pushade filer.
- Gatuadresser tas inte med, inte ens för avlidna.

## Den privata familjeversionen

- `privat/` står i `.gitignore` och pushas aldrig. Där finns:
  - `familj.js`: namn och datum för levande, nycklade på samma `id` som i `data.js`.
  - `losenord.txt` och `salt.txt`: lösenordet för familjeversionen.
- `node bygg-privat.mjs` bygger `privat/simons-slakt-privat.html` och den
  krypterade `familj/index.html`. Den krypterade filen **ska** committas och
  pushas efter varje ändring i `data.js` eller `privat/familj.js`.
- **Byt inte `id` på befintliga personer.** `privat/familj.js` refererar till dem.
  Måste ett id ändras, uppdatera `privat/familj.js` samtidigt och kör
  `node bygg-privat.mjs`. Skriptet stoppar om ett id inte finns.

## Arbetsflöde

1. `git pull --rebase` innan du börjar. Flera agenter arbetar i repot.
2. Ändra i `data.js`. Formatet beskrivs i början av filen och i README.
3. Följ kartreglerna nedan när du lägger till anor eller ändrar platsuppgifter.
4. Höj `?v=` i `index.html` för varje ändrat skript (`data.js`, `app.js`,
   `karta-data.js` eller `karta.js`).
5. Kör `node bygg-privat.mjs`.
6. Kontrollera kartan i båda versionerna för alla berörda profiler.
7. Committa `data.js`, `index.html`, `familj/index.html` och övrigt du ändrat.
   Kontrollera att inget i `privat/` är med.

## Kartan i alla släktträd

- **Varje ny avliden ana med en registrerad plats ska visas på kartan för
  varje profil som har personen som ana.** Det gäller även sidogrenar i
  Simons träd som är raka anor i andra träd. Visa aldrig levande personers orter.
- Kontrollera `bornPlace`, `diedPlace`, `place` och `mapEvents`. Återanvänd
  rätt kartpunkt i `karta-data.js` eller lägg till en ny med koordinater och
  register-id från Kartverket (Norge) eller GeoNames. Lägg till alternativa
  ortnamn vid behov. Använd `SLAKT_MAP_PLACE_LISTS` för listor som kräver
  särskild uppdelning.
- Använd gårdens läge när det är känt. Annars använder du närmaste kända
  ort eller socken som källorna stöder. Behåll gårdsnamnet i personkortet.
  Gissa inte om flera platser har samma namn. Redovisa olösta fall för Simon.
- Välj hela kartan och alla tidsperioder. Kontrollera att varje ny ana med
  platsuppgift finns under minst en kartpunkt i varje berört träd.
  Det räcker inte att personen står under ”Platsuppgifter utan kartpunkt”.

## Källor och osäkerhet

- `sources` är länkar till arkiv (Digitalarkivet, Riksarkivet m.fl.).
- Uppgifter utan länk visas som "Släktens anteckningar". Släktmaterialet kommer
  till stor del från Britt-Marie Apel Lindblads sammanställning (MinSläkt, 2021).
- Använd `caution` för motstridiga uppgifter och `tentative` för sannolika men
  obelagda föräldralänkar. Hellre "Okänd" än en gissning.
- Sök inte upp levande personer på nätet om inte Simon uttryckligen ber om det.

## Historiska bilder

- Visa historiska släktbilder som får återpubliceras direkt i den publika utgåvan,
  på personkortet eller i relevant berättelse. Lägg till en bildtext och ange
  källa, sida och fotograf eller bildsamling när uppgifterna finns. Länka till
  originalet när det är tillgängligt.
- Om en person är belagd i ett gruppfoto men placeringen är okänd, visa gruppen
  och skriv vad källan faktiskt bekräftar. Peka inte ut en enskild person på
  chans. Ändra inte reglerna ovan om levande personers anonymitet.
- Om rätten att återpublicera är oklar, länka till källan i stället för att
  kopiera bilden till det publika repot.
