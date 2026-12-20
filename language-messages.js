/* Spelmeldingen met spelersnamen en andere wisselende waarden. */
(function(){
  'use strict';
  const rows=[
  [
    "{0} WINT!",
    "{0} WINS!",
    "{0} GEWINNT!",
    "{0} GAGNE !"
  ],
  [
    "{0} heeft als eerste vak 48 (FINISH) bereikt!",
    "{0} reached square 48 (FINISH) first!",
    "{0} hat als Erster Feld 48 (ZIEL) erreicht!",
    "{0} a atteint la case 48 (ARRIVÉE) en premier !"
  ],
  [
    "{0} komt op een gans en loopt 4 vakjes extra vooruit!",
    "{0} lands on a goose and moves 4 extra spaces!",
    "{0} landet auf einer Gans und zieht 4 Felder weiter!",
    "{0} tombe sur une oie et avance de 4 cases !"
  ],
  [
    "{0} steekt de brug over en springt direct naar vak 12!",
    "{0} crosses the bridge and goes straight to square 12!",
    "{0} überquert die Brücke und zieht direkt auf Feld 12!",
    "{0} traverse le pont et va directement à la case 12 !"
  ],
  [
    "{0} rust even uit in de herberg en slaat 1 beurt over.",
    "{0} rests at the inn and skips 1 turn.",
    "{0} ruht sich im Gasthaus aus und setzt 1 Runde aus.",
    "{0} se repose à l’auberge et passe 1 tour."
  ],
  [
    "{0} is in de put gevallen en wacht tot een andere speler erin valt (of max. 2 beurten)!",
    "{0} fell into the well and waits for another player to fall in (up to 2 turns)!",
    "{0} ist in den Brunnen gefallen und wartet, bis ein anderer Spieler hineinfällt (max. 2 Runden)!",
    "{0} est tombé dans le puits et attend qu’un autre joueur y tombe (2 tours maximum) !"
  ],
  [
    "{0} verdwaalt in het doolhof en gaat terug naar vak 25!",
    "{0} gets lost in the maze and returns to square 25!",
    "{0} verirrt sich im Labyrinth und geht zurück auf Feld 25!",
    "{0} se perd dans le labyrinthe et retourne à la case 25 !"
  ],
  [
    "{0} belandt in de gevangenis en slaat 2 beurten over!",
    "{0} goes to jail and skips 2 turns!",
    "{0} landet im Gefängnis und setzt 2 Runden aus!",
    "{0} va en prison et passe 2 tours !"
  ],
  [
    "{0} komt op het doodshoofd en moet helemaal terug naar START!",
    "{0} lands on the skull and goes all the way back to START!",
    "{0} landet auf dem Totenkopf und muss zurück zum START!",
    "{0} tombe sur le crâne et retourne au DÉPART !"
  ],
  [
    "{0} neemt {1} {2}! Daarna ga je 2 vakjes terug.",
    "{0} takes {1} {2}! Then move back 2 spaces.",
    "{0} nimmt {1} {2}! Danach geht es 2 Felder zurück.",
    "{0} prend {1} {2} ! Puis reculez de 2 cases."
  ],
  [
    "{0} neemt {1} {2}!",
    "{0} takes {1} {2}!",
    "{0} nimmt {1} {2}!",
    "{0} prend {1} {2} !"
  ],
  [
    "{0} trekt een vraagkaart:",
    "{0} draws a question card:",
    "{0} zieht eine Fragekarte:",
    "{0} tire une carte-question :"
  ],
  [
    "{0}, kies iemand aan tafel die 2 slokken moet nemen!",
    "{0}, choose someone to take 2 sips!",
    "{0}, wähle jemanden, der 2 Schlucke nimmt!",
    "{0}, choisissez quelqu’un qui doit prendre 2 gorgées !"
  ],
  [
    "De speler links van {0} neemt 2 slokken!",
    "The player to the left of {0} takes 2 sips!",
    "Die Person links von {0} nimmt 2 Schlucke!",
    "La personne à gauche de {0} prend 2 gorgées !"
  ],
  [
    "De speler rechts van {0} neemt 2 slokken!",
    "The player to the right of {0} takes 2 sips!",
    "Die Person rechts von {0} nimmt 2 Schlucke!",
    "La personne à droite de {0} prend 2 gorgées !"
  ],
  [
    "{0} trekt een spicy vraag:",
    "{0} draws a spicy question:",
    "{0} zieht eine pikante Frage:",
    "{0} tire une question épicée :"
  ],
  [
    "{0} is op het radje-vakje. Draai aan het rad:",
    "{0} landed on the wheel. Spin it:",
    "{0} ist auf dem Rad-Feld. Dreht das Rad:",
    "{0} est sur la case roue. Tournez-la :"
  ],
  [
    "{0} zit in de gevangenis! Sla 3 beurten over én drink mee met iedereen, OF drink een gelijke hoeveelheid drank op om hem direct over te slaan!",
    "{0} is in jail! Skip 3 turns and drink with everyone, or take an equal amount to leave immediately!",
    "{0} sitzt im Gefängnis! Setze 3 Runden aus und trinke mit allen, oder nimm die gleiche Menge, um sofort frei zu sein!",
    "{0} est en prison ! Passez 3 tours et buvez avec les autres, ou prenez la même quantité pour sortir immédiatement !"
  ],
  [
    "{0}, kies jouw 1 drinkbuddy! Elke keer dat jij drinkt, drinkt je buddy mee.",
    "{0}, choose your drink buddy! They drink whenever you do.",
    "{0}, wähle deinen Trinkbuddy! Er trinkt jedes Mal mit dir.",
    "{0}, choisissez votre partenaire ! Il boit chaque fois que vous buvez."
  ],
  [
    "{0} staat veilig!",
    "{0} is safe!",
    "{0} ist sicher!",
    "{0} est en sécurité !"
  ],
  [
    "{0} koos {1} {2} als drinkbuddy!",
    "{0} chose {1} {2} as their drink buddy!",
    "{0} hat {1} {2} als Trinkbuddy gewählt!",
    "{0} a choisi {1} {2} comme partenaire !"
  ],
  [
    "{0} slaat deze beurt over (nog {1} over)!",
    "{0} skips this turn ({1} remaining)!",
    "{0} setzt diese Runde aus (noch {1})!",
    "{0} passe ce tour (encore {1}) !"
  ],
  [
    "{0} gooide {1}!",
    "{0} rolled {1}!",
    "{0} hat {1} gewürfelt!",
    "{0} a obtenu {1} !"
  ],
  [
    "{0} begint in het midden! Gooi de dobbelsteen.",
    "{0} starts in the middle! Roll the die.",
    "{0} startet in der Mitte! Würfle.",
    "{0} commence au milieu ! Lancez le dé."
  ],
  [
    "{0} landt op Opnieuw Gooien! Gooi nog een keer!",
    "{0} landed on Roll Again! Roll once more!",
    "{0} landet auf Noch einmal würfeln! Würfle erneut!",
    "{0} est sur Relancez ! Lancez encore !"
  ],
  [
    "{0} wint Hersenspinsels!",
    "{0} wins Brain Twists!",
    "{0} gewinnt die Gedankenspiele!",
    "{0} remporte Casse-tête !"
  ],
  [
    "{0} verdient een taartpunt voor {1}!",
    "{0} earns a pie point for {1}!",
    "{0} verdient einen Tortenpunkt für {1}!",
    "{0} gagne un quartier pour {1} !"
  ],
  [
    "{0} heeft het antwoord fout.",
    "{0} got the answer wrong.",
    "{0} hat falsch geantwortet.",
    "{0} a donné une mauvaise réponse."
  ],
  [
    "{0} heeft Hersenspinsels gewonnen!",
    "{0} won Brain Twists!",
    "{0} hat die Gedankenspiele gewonnen!",
    "{0} a gagné Casse-tête !"
  ],
  [
    "Goed geantwoord! {0} mag nog een keer gooien.",
    "Correct! {0} may roll again.",
    "Richtig! {0} darf noch einmal würfeln.",
    "Bonne réponse ! {0} peut relancer."
  ],
  [
    "{0} is aan de beurt! Gooi de dobbelsteen.",
    "It is {0}’s turn! Roll the die.",
    "{0} ist dran! Würfle.",
    "Au tour de {0} ! Lancez le dé."
  ],
  [
    "Startkaart in het midden is {0}. Kies een aansluitende kaart en raad hoger of lager.",
    "The starting card in the middle is {0}. Choose an adjacent card and guess higher or lower.",
    "Die Startkarte in der Mitte ist {0}. Wähle eine angrenzende Karte und rate höher oder niedriger.",
    "La carte de départ au centre est {0}. Choisissez une carte voisine et devinez plus haut ou plus bas."
  ],
  [
    "Vergelijk met kaart {0}: wordt de kaart Hoger of Lager?",
    "Compare with card {0}: will it be higher or lower?",
    "Vergleiche mit Karte {0}: höher oder niedriger?",
    "Comparez avec la carte {0} : plus haut ou plus bas ?"
  ],
  [
    "Wordt de kaart Hoger of Lager dan {0}?",
    "Will the card be higher or lower than {0}?",
    "Ist die Karte höher oder niedriger als {0}?",
    "La carte sera-t-elle plus haute ou plus basse que {0} ?"
  ],
  [
    "Goed! Het was {0}. Ga door of geef de beurt door!",
    "Correct! It was {0}. Continue or pass the turn!",
    "Richtig! Es war {0}. Weiter oder gib den Zug ab!",
    "Bravo ! C’était {0}. Continuez ou passez votre tour !"
  ],
  [
    "Fout! Het was {0}. {1} krijgt +{2} punt(en)!",
    "Wrong! It was {0}. {1} gets +{2} point(s)!",
    "Falsch! Es war {0}. {1} erhält +{2} Punkt(e)!",
    "Faux ! C’était {0}. {1} gagne +{2} point(s) !"
  ],
  [
    "Nieuwe beurt voor {0}! Kies een aansluitende dichte kaart.",
    "New turn for {0}! Choose an adjacent face-down card.",
    "Neue Runde für {0}! Wähle eine angrenzende verdeckte Karte.",
    "Au tour de {0} ! Choisissez une carte voisine cachée."
  ],
  [
    "Beurt doorgegeven aan {0}!",
    "Turn passed to {0}!",
    "Zug an {0} weitergegeben!",
    "Tour passé à {0} !"
  ],
  [
    "{0} slaat een pion van {1} terug naar start!",
    "{0} sends a pawn belonging to {1} back to start!",
    "{0} schlägt eine Figur von {1} zurück zum Start!",
    "{0} renvoie un pion de {1} au départ !"
  ],
  [
    "{0} heeft alle 4 de pionnen binnen en WINT!",
    "{0} brought all 4 pawns home and WINS!",
    "{0} hat alle 4 Figuren im Ziel und GEWINNT!",
    "{0} a ramené les 4 pions et GAGNE !"
  ],
  [
    "Beurt voor {0} {1} — tik op de dobbelsteen!",
    "{0} {1}’s turn — tap the die!",
    "{0} {1} ist dran — tippe auf den Würfel!",
    "Au tour de {0} {1} — touchez le dé !"
  ],
  [
    "Geen mogelijke zet! Beurt naar {0} {1}.",
    "No possible move! Turn goes to {0} {1}.",
    "Kein Zug möglich! {0} {1} ist dran.",
    "Aucun coup possible ! Au tour de {0} {1}."
  ],
  [
    "{0} gooide {1}! Tik op een oplichtende pion om te verplaatsen.",
    "{0} rolled {1}! Tap a highlighted pawn to move it.",
    "{0} hat {1} gewürfelt! Tippe auf eine leuchtende Figur.",
    "{0} a obtenu {1} ! Touchez un pion éclairé pour le déplacer."
  ],
  [
    "Tik op een tand ({0} over)",
    "Tap a tooth ({0} left)",
    "Tippe auf einen Zahn (noch {0})",
    "Touchez une dent (encore {0})"
  ],
  [
    "{0} krijgt +3 strafpunten!",
    "{0} gets +3 penalty points!",
    "{0} erhält +3 Strafpunkte!",
    "{0} reçoit +3 points de pénalité !"
  ],
  [
    "{0} neemt 3 slokken!",
    "{0} takes 3 sips!",
    "{0} nimmt 3 Schlucke!",
    "{0} prend 3 gorgées !"
  ],
  [
    "Gekozen: {0}. Tik op de munt om te flippen!",
    "Chosen: {0}. Tap the coin to flip it!",
    "Gewählt: {0}. Tippe auf die Münze!",
    "Choix : {0}. Touchez la pièce pour la lancer !"
  ],
  [
    "Winnaar: {0}",
    "Winner: {0}",
    "Gewinner: {0}",
    "Gagnant : {0}"
  ],
  [
    "{0} wint!",
    "{0} wins!",
    "{0} gewinnt!",
    "{0} gagne !"
  ],
  [
    "Je scoorde {0} punten met de 6 leuke dingetjes!",
    "You scored {0} points with the 6 fun items!",
    "Du hast mit den 6 Dingen {0} Punkte erzielt!",
    "Vous avez marqué {0} points avec les 6 objets !"
  ],
  [
    "{0} weigert en krijgt -1 punt!",
    "{0} declines and loses 1 point!",
    "{0} lehnt ab und verliert 1 Punkt!",
    "{0} refuse et perd 1 point !"
  ],
  [
    "{0} weigert en neemt 3 slokken!",
    "{0} declines and takes 3 sips!",
    "{0} lehnt ab und nimmt 3 Schlucke!",
    "{0} refuse et prend 3 gorgées !"
  ],
  [
    "Meerderheid ({0} x Liegt)! {1} {2} neemt 2 slokken!",
    "Majority ({0} votes for lying)! {1} {2} takes 2 sips!",
    "Mehrheit ({0} Stimmen für Lüge)! {1} {2} nimmt 2 Schlucke!",
    "Majorité ({0} votes pour mensonge) ! {1} {2} prend 2 gorgées !"
  ],
  [
    "Meerderheid gelooft {0}! Beschuldigers nemen 1 slok!",
    "The majority believes {0}! Accusers take 1 sip!",
    "Die Mehrheit glaubt {0}! Die Ankläger nehmen 1 Schluck!",
    "La majorité croit {0} ! Les accusateurs prennent 1 gorgée !"
  ],
  [
    "{0} goed geraden!",
    "{0} guessed correctly!",
    "{0} hat richtig geraten!",
    "{0} a bien deviné !"
  ],
  [
    "Fouten: {0}/6 — Beker loopt vol!",
    "Mistakes: {0}/6 — the cup is filling!",
    "Fehler: {0}/6 — der Becher füllt sich!",
    "Erreurs : {0}/6 — le gobelet se remplit !"
  ],
  [
    "Fouten: {0}/6 — Touwbrug stort in!",
    "Mistakes: {0}/6 — the rope bridge is collapsing!",
    "Fehler: {0}/6 — die Seilbrücke bricht ein!",
    "Erreurs : {0}/6 — le pont de corde s’effondre !"
  ],
  [
    "STARTLETTER: {0}",
    "STARTING LETTER: {0}",
    "ANFANGSBUCHSTABE: {0}",
    "LETTRE DE DÉPART : {0}"
  ],
  [
    "THEMA: {0}",
    "THEME: {0}",
    "THEMA: {0}",
    "THÈME : {0}"
  ],
  [
    "{0} legt {1} {2} af en deelt {3} slok(ken) uit aan {4}.",
    "{0} discards {1} {2} and gives {3} sip(s) to {4}.",
    "{0} legt {1} {2} ab und verteilt {3} Schluck(e) an {4}.",
    "{0} défausse {1} {2} et donne {3} gorgée(s) à {4}."
  ],
  [
    "{0} heeft de meeste kaarten ({1}) en moet de bus in!",
    "{0} has the most cards ({1}) and must ride the bus!",
    "{0} hat die meisten Karten ({1}) und muss in den Bus!",
    "{0} a le plus de cartes ({1}) et doit monter dans le bus !"
  ],
  [
    "Goed! {0} trok {1} {2}.",
    "Correct! {0} drew {1} {2}.",
    "Richtig! {0} zog {1} {2}.",
    "Bravo ! {0} a tiré {1} {2}."
  ],
  [
    "{0} voert de Dare uit!",
    "{0} takes the dare!",
    "{0} macht die Aufgabe!",
    "{0} relève le défi !"
  ],
  [
    "Je gooide {0}. Nog een keer gooien of vastzetten?",
    "You rolled {0}. Roll again or keep it?",
    "Du hast {0} gewürfelt. Noch einmal würfeln oder behalten?",
    "Vous avez obtenu {0}. Relancer ou garder ?"
  ],
  [
    "LINGO! Het woord was {0}!",
    "LINGO! The word was {0}!",
    "LINGO! Das Wort war {0}!",
    "LINGO ! Le mot était {0} !"
  ],
  [
    "Het woord was {0}.",
    "The word was {0}.",
    "Das Wort war {0}.",
    "Le mot était {0}."
  ],
  [
    "{0} scoorde {1} pt op {2}!",
    "{0} scored {1} points in {2}!",
    "{0} erzielte {1} Punkte in {2}!",
    "{0} a marqué {1} points dans {2} !"
  ],
  [
    "{0} pakte {1} {2} en past.",
    "{0} drew {1} {2} and passes.",
    "{0} zieht {1} {2} und passt.",
    "{0} a pioché {1} {2} et passe."
  ],
  [
    "{0} is aan de beurt.",
    "It is {0}’s turn.",
    "{0} ist dran.",
    "Au tour de {0}."
  ]
];
  const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const compiled=rows.map(([source,...translations])=>{
    const keys=[];
    const pattern=source.split(/(\{\d+(?::t)?\})/).map(part=>{
      const m=/^\{(\d+)(:t)?\}$/.exec(part);
      if(!m)return escape(part);
      keys.push({index:Number(m[1]),translate:Boolean(m[2])});return '(.+?)';
    }).join('');
    return {rx:new RegExp('^'+pattern+'$','u'),keys,translations};
  });
  window.GameLanguageMessages={translate(s,lang,lookup,isName){
    if(s.length<8||s.length>500)return null;
    const i=['en','de','fr'].indexOf(lang);if(i<0)return null;
    for(const entry of compiled){
      const m=entry.rx.exec(s);if(!m)continue;
      const values=[];
      entry.keys.forEach((key,j)=>{const v=m[j+1];values[key.index]=key.translate&&!isName(v)?(lookup(v)||v):v;});
      return entry.translations[i].replace(/\{(\d+)\}/g,(_,n)=>values[Number(n)]??'');
    }
    return null;
  }};
})();