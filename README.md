# slakttrad

[Öppna Simons släkt på GitHub Pages](https://swold99.github.io/slakttrad/)

Ett källbelagt släktträd med historiska grenar i Sverige och Norge, publicerat med GitHub Pages.

## Filer

- `index.html` – sidans skal
- `style.css` – utseendet
- `data.js` – **all släktdata**. En rad per person; formatet förklaras överst i filen.
- `app.js` – logiken: släktskapsord, anenummer, solfjäder, register, GEDCOM-export

Ingen byggprocess. Ändra `data.js`, ladda om sidan.

### Sidogrenar

Släktingar som inte är raka anor visas från den ana de hör ihop med. Hela kedjan
av `parents` till en gemensam ana måste finnas i `data.js`. En avliden släkting lyfts fram
på anans sida om personen är med i en berättelse eller har fältet `highlight`,
en källbelagd mening om vad som är intressant: `"highlight":"Grundade idrottsföreningen 1917."`.

Ange fosterföräldrar som person-id i `fosterParents`. Personkorten visar länken
från båda håll. Anlistor, släktskapsberäkningar och GEDCOM använder `parents`.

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

`familj/kallmaterial.json` skyddar de privata källfilerna med samma lösenord
som familjesidan. Git innehåller den krypterade kopian. Node räcker för att
återställa filerna på en annan dator.

1. Hämta senaste versionen med `git pull --rebase`.
2. Kör `node synka-privat.mjs import`.
3. Ange lösenordet till familjesidan. Skriptet återställer filerna i `privat/`.

Om filerna skiljer sig från arkivet, spara dina lokala ändringar innan du kör
`node synka-privat.mjs import --replace`.

Kör `node bygg-privat.mjs` efter ändringar i källfilerna eller i lösenordet.
Kör sedan `node synka-privat.mjs export`. Committa `familj/kallmaterial.json`
tillsammans med övriga ändringar enligt [AGENTS.md](AGENTS.md).

### Lösenordsskyddad version på nätet

1. Skriv lösenordet i `privat/losenord.txt` (pushas aldrig). Stora/små bokstäver
   och mellanslag/bindestreck räknas som samma sak, så `Hej Mormor` = `hej-mormor`.
2. Kör `node bygg-privat.mjs`. Då skapas även `familj/index.html`, krypterad med
   AES-256 (PBKDF2, 600 000 varv). Den filen är säker att pusha.
3. Dela `https://swold99.github.io/slakttrad/familj/?jag=mormor` och lösenordet.

`privat/salt.txt` skapas automatiskt. Låt den vara kvar så att "Kom ihåg mig"
fortsätter fungera efter ombyggen. Byt lösenord genom att ändra filen och bygga om;
tidigare versioner finns kvar i git-historiken med det gamla lösenordet.
