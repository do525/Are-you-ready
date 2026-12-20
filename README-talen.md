# Taalkeuze

De knop bovenaan het startscherm en in het spellenoverzicht biedt Nederlands, Engels, Duits en Frans. De keuze wordt per apparaat bewaard. In een kamer blijft de spelstaat in de oorspronkelijke taal, zodat spelers hun eigen taal kunnen gebruiken. Bij woordspellen kiest de spelleider de woorden.

## Online zetten
Upload ook `language.js`, `language-messages.js`, de hele map `languages`, en de aangepaste bestanden `index.html`, `style.css`, `room-sync.js`, `games-party.js`, `game-upgrades.js` en `game-upgrades-ui.js`.

De vertalingen zijn lokaal gegenereerd met Argos Translate. Controleer belangrijke quizvragen en spelregels waar nodig. Zelf ingevoerde vragen en namen worden niet naar een vertaaldienst verzonden.

## Taalbestanden opnieuw bouwen op Windows
De bouwscripts zijn alleen voor het bijwerken van vertalingen. De website heeft ze niet nodig.

1. Installeer Node.js en uv.
2. Voer `python prepare-language-models.py` uit met Python 3.9 of nieuwer.
3. Voer `node --expose-internals build-language-corpus.cjs "$env:TEMP/party-game-language-build/corpus.json"` uit.
4. Voer `uv run --system-certs --no-project --with 'ctranslate2>=4,<5' --with 'sentencepiece>=0.2,<1' python build-language-packs.py` uit.
5. Voer `node finish-language-packs.cjs` uit.

De modellen komen van https://www.argosopentech.com/ en de openbare modelopslag https://data.argosopentech.com/argospm/v1/. Landnamen komen mede uit `countries-source.json`, zie `countries-LICENSE.txt`. De vertaalmodellen worden niet meegeleverd met de website.
