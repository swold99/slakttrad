# slakttrad

[Öppna Simons släkt på GitHub Pages](https://swold99.github.io/slakttrad/)

Ett källbelagt släktträd med historiska grenar i Sverige och Norge, publicerat med GitHub Pages.

## Filer

- `index.html` – sidans skal
- `style.css` – utseendet
- `data.js` – **all släktdata**. En rad per person; formatet förklaras överst i filen.
- `app.js` – logiken: släktskapsord, anenummer, solfjäder, register, GEDCOM-export

Ingen byggprocess. Ändra `data.js`, ladda om sidan.

## Personlig länk

Lägg till `?jag=` för att sidan ska tilltala besökaren direkt, t.ex. `…/?jag=mormor`
så står det *din far* i stället för *Simons mormors far*.
Giltiga värden: `simon`, `mamma`, `pappa`, `mormor`, `morfar`, `farmor`, `farfar`, `annan`.
Morbrorn född 1969 har `?jag=morbror`. Kusinen född 2005 har `?jag=kusin1`.

## Testa lokalt

    python3 -m http.server

och öppna http://localhost:8000.

## Privat familjeutgåva

Den publika siten visar nutida personer utan namn (födelseår får finnas med). För familjen finns
en privat utgåva med allt ifyllt:

1. Namn och årtal ligger i `privat/familj.js`. Mappen `privat/` står i `.gitignore`
   och pushas aldrig (repot är publikt, så GitHub Releases är inget alternativ).
2. Bygg med `node bygg-privat.mjs`.
3. Resultatet är en enda fil, `privat/simons-slakt-privat.html`, som går att
   mejla eller AirDroppa. Den fungerar utan internet, förutom länkarna till arkiven.

Bygg om efter varje ändring i `data.js` eller `privat/familj.js`.

### Arbeta på flera datorer

`familj/kallmaterial.age` innehåller `familj.js`, `losenord.txt` och `salt.txt`
krypterade med en separat [age-nyckel](https://github.com/FiloSottile/age).
Samma Git-repo innehåller både det krypterade källmaterialet och den publika sidan.

1. Installera age 1.3 eller senare. På macOS med Homebrew kan du köra
   `brew install age`.
2. Kopiera originalnyckeln via en säker kanal till
   `~/.config/slakttrad/age-key.txt` på datorn. Förvara nyckeln utanför repot.
3. Hämta senaste versionen med `git pull --rebase`.
4. Kör `node synka-privat.mjs import` för att återställa filerna i `privat/`.
   Om lokala filer skiljer sig från arkivet, spara dina ändringar innan du kör
   `node synka-privat.mjs import --replace`.

Efter ändringar i de privata källfilerna kör du `node synka-privat.mjs export`.
Committa `familj/kallmaterial.age` tillsammans med övriga ändringar enligt
arbetsflödet i [AGENTS.md](AGENTS.md). Kör `node bygg-privat.mjs` för att återskapa den lokala
HTML-filen och bygga om den lösenordsskyddade sidan.

### Lösenordsskyddad version på nätet

1. Skriv lösenordet i `privat/losenord.txt` (pushas aldrig). Stora/små bokstäver
   och mellanslag/bindestreck räknas som samma sak, så `Hej Mormor` = `hej-mormor`.
2. Kör `node bygg-privat.mjs`. Då skapas även `familj/index.html`, krypterad med
   AES-256 (PBKDF2, 600 000 varv). Den filen är säker att pusha.
3. Dela `https://swold99.github.io/slakttrad/familj/?jag=mormor` och lösenordet.

`privat/salt.txt` skapas automatiskt. Låt den vara kvar så att "Kom ihåg mig"
fortsätter fungera efter ombyggen. Byt lösenord genom att ändra filen och bygga om;
tidigare versioner finns kvar i git-historiken med det gamla lösenordet.
