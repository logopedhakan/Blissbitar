# Blissbitar

Skriv med blissymboler genom att välja symboldelar på ett tangentbord.

Tangentbordet ligger i skärmens nederkant och har 12 × 2 rutor. En ruta står
för en hel familj av former. Välj de delar som symbolen är byggd av, så visas
orden som passar. Klicka på ett ord så hamnar det i skrivytan överst. Där går
det också att skriva vanlig text, som visas med blissymboler.

## Starta

Öppna `Blissbitar.html` i en webbläsare. Inget behöver installeras.
Texten och inställningarna sparas i webbläsaren på den egna datorn.

På webbadressen <https://logopedhakan.github.io/Blissbitar/> går det också att
ladda ner Blissbitar som app, under Inställningar. Appen fungerar även utan nät.

## Filerna

- `Blissbitar.html`, `blissbitar.js` – programmet
- `index.html` – webbadressens startsida, skickar vidare till programmet
- `manifest.webmanifest`, `sw.js`, `ikoner/` – för appen. Nya filer i programmet
  ska läggas till i listan i `sw.js`
- `motor/` – ritmotorn och symbolerna. Exakta kopior, ska inte redigeras
  (kontrollsummor i `bliss-motor.lock.json`)
- `skriv/` – reglerna som gör text till blissymboler, kopior från
  [Blissverktyget](https://github.com/logopedhakan/Blissverktyg)
- `typsnitt/` – Atkinson Hyperlegible Next och dess licens

## Licenser

- Ritmotorn: © AnyCom AB, CC BY 4.0
- Blissymbolics © C.K. Bliss 1949, 1965
- Symbolerna: © Blissymbolics Communication International (BCI), CC BY-SA 4.0
- Synonymer ur Swesaurus och ordfrekvenser ur SUC 3.0: Språkbanken Text,
  Göteborgs universitet, CC BY 4.0
- Skrivreglerna: © John Säbom, MIT, från Bliss-glosor (johbom/blissmaiker)
- Typsnittet: SIL OFL 1.1, se `typsnitt/OFL-next.txt`

Se [LICENSE](LICENSE) för vad som gäller för koden och för symbolerna.
