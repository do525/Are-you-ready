# Are You Ready? op GitHub Pages

## De huidige site van do525 herstellen

De 95 bestanden in [Are-you-ready](https://github.com/do525/Are-you-ready) stonden bij de controle allemaal in de hoofdmap. Het spel zocht onder meer naar `layouts/menu.js`. Doordat het menu ontbrak, stopte het opstarten voordat de twee knoppen actief werden. Ook de afbeeldingen en de lettertypen hadden een ander adres.

1. Open op je computer de map [GitHub-herstel](GitHub-herstel/). Selecteer met **Ctrl+A** alle 14 bestanden.
2. Open [Bestanden uploaden naar Are-you-ready](https://github.com/do525/Are-you-ready/upload/main). Sleep de 14 bestanden naar die pagina en kies **Commit changes**. Laat alle andere bestanden staan.
3. Wacht tot GitHub Pages klaar is met publiceren. Open [het spel](https://do525.github.io/Are-you-ready/) en ververs met **Ctrl+F5**. Controleer **Kies een spel** en **Meedoen met code**.

Dit herstel is bedoeld voor de bestaande upload van versie 9. De 14 bestanden bevatten alleen de wijzigingen. Voor een volledige nieuwe installatie met alle 61 spellen zonder submappen kun je [GitHub-zonder-mappen.zip](GitHub-zonder-mappen.zip) uitpakken en alle uitgepakte bestanden samen uploaden.

## Een nieuwe site met submappen maken

De oorspronkelijke [GitHub-upload](GitHub-upload/) en [zip met submappen](GitHub-upload.zip) gebruiken de mappen `assets` en `layouts`. Deze stappen gelden alleen voor die variant.

1. Open op GitHub de repository voor het spel of [maak een nieuwe repository](https://github.com/new). Je kunt bijvoorbeeld `are-you-ready` als naam kiezen.
2. Open de map **GitHub-upload** in Verkenner. Selecteer de **inhoud** met **Ctrl+A**. Sleep die naar **Add file → Upload files** op GitHub. Kies bij een lege repository **uploading an existing file**. De [webuploader van GitHub](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository) kan de 97 bestanden in één keer verwerken.
3. Kies **Commit changes**. Controleer of `index.html` direct naast `assets` en `layouts` staat op de branch `main`. Laat de zip en de mappen `Spel` en `Archief` op je computer staan.
4. Ga naar **Settings → Pages**. Selecteer bij **Source** de optie **Deploy from a branch**. Kies **main** en **/ (root)** en klik op **Save**. Zie [GitHub Pages instellen](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
5. Wacht tot de publicatie klaar is en klik bij **Pages** op **Visit site**. Bewaar dit webadres voor je spelers.

## Samen spelen

- **Spelleider** — Open de gepubliceerde site. Tik op **Meedoen met code**, vul een bijnaam in en kies **Kamer aanmaken**. Wacht op de melding dat de kamer live is.
- **Andere spelers** — Scan de QR-code met de camera van je telefoon, open de link en kies een bijnaam. Je kunt ook op dezelfde site via **Meedoen met code** de zes tekens van de kamer invoeren.
- **Starten** — Zodra de spelers erbij staan, tikt de spelleider op **Sluiten** en kiest een spel. De kamer blijft actief. Kies na afloop als spelleider **Kamer verlaten** om de kamer te sluiten.

De QR-code gebruikt automatisch het adres van de geopende site. Open voor een telefoontest de HTTPS-link van GitHub Pages. Een adres met `127.0.0.1` of `localhost` wijst op elke telefoon naar die telefoon zelf. Alle spelers hebben internet nodig.

## Over de kamers

De bestaande Firebase-koppeling is al ingesteld. De spelleider en een gast konden in twee aparte browsers via een uitgelezen QR-code verbinden en in Vierkant de beurt aan elkaar doorgeven. De test gebruikte de lokale uploadbestanden en een tijdelijke live kamer. De kamer is daarna gesloten.

Deel een kamercode alleen met de groep. De velden voor uitgever, contact, website en privacyverklaring zijn nog leeg. Bekijk voor een brede publicatie de [aandachtspunten voor beheer en privacy](Spel/UITBRENGEN.md).
