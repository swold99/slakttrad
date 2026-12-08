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

## Testa lokalt

    python3 -m http.server

och öppna http://localhost:8000.
