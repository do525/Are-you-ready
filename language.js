/* Lokale taalkeuze. Kamergegevens behouden hun oorspronkelijke waarden. */
(function(){
  'use strict';
  const base=new URL('.',document.currentScript.src);
  const supported=['nl','en','de','fr'];
  const labels={
    nl:['Taal','Kies je taal','Deze keuze geldt voor dit apparaat. De spelleider bepaalt de woorden in woordspellen in een kamer.','Vertaling laden…','De vertaling kon niet worden geladen. Probeer opnieuw.','Sluiten'],
    en:['Language','Choose your language','This choice applies to this device. The host chooses the words in room word games.','Loading translation…','The translation could not be loaded. Please try again.','Close'],
    de:['Sprache','Sprache wählen','Diese Auswahl gilt für dieses Gerät. In Wortspielen im Raum bestimmt die Spielleitung die Wörter.','Übersetzung wird geladen…','Die Übersetzung konnte nicht geladen werden. Bitte erneut versuchen.','Schließen'],
    fr:['Langue','Choisissez votre langue','Ce choix s’applique à cet appareil. Dans les jeux de mots en salon, l’animateur choisit les mots.','Chargement de la traduction…','Impossible de charger la traduction. Réessayez.','Fermer']
  };
  const manual={
    'TIK ERGENS OM TE STARTEN':['TAP ANYWHERE TO START','ZUM STARTEN ANTIPPEN','TOUCHEZ POUR COMMENCER'],
    '🏆 Normale Modus':['🏆 Normal mode','🏆 Normalmodus','🏆 Mode normal'],
    '✍️ Vragen':['✍️ Questions','✍️ Fragen','✍️ Questions'],
    '📱 QR Koppel':['📱 Connect QR','📱 QR verbinden','📱 Connexion QR'],
    '🚪 Verlaten':['🚪 Leave','🚪 Verlassen','🚪 Quitter'],
    '← Games':['← Games','← Spiele','← Jeux'],
    'INSTELLEN':['SETUP','EINSTELLEN','CONFIGURATION'],
    '? Regels':['? Rules','? Regeln','? Règles'],
    'Spel':['Game','Spiel','Jeu'],
    'Kies jullie spelers en start direct!':['Choose your players and start!','Spieler auswählen und starten!','Choisissez les joueurs et lancez la partie !'],
    'Kies Tegenstander':['Choose opponent','Gegner wählen','Choisir un adversaire'],
    '1 Speler (vs AI)':['1 Player (vs AI)','1 Spieler (gegen KI)','1 joueur (contre l’IA)'],
    'Speel alleen tegen de computer':['Play against the computer','Gegen den Computer spielen','Jouer contre l’ordinateur'],
    '2 Spelers (1 vs 1)':['2 Players (1 vs 1)','2 Spieler (1 gegen 1)','2 joueurs (1 contre 1)'],
    'Speel samen op één scherm':['Play together on one screen','Zusammen an einem Bildschirm spielen','Jouer ensemble sur un écran'],
    '🎯 Kies quizthema’s':['🎯 Choose quiz themes','🎯 Quizthemen wählen','🎯 Choisir les thèmes du quiz'],
    'Kies één of meer thema’s, of speel gemengd. Elke keuze bevat drie vragen.':['Choose one or more themes, or play mixed. Each theme has three questions.','Wähle ein oder mehrere Themen oder spiele gemischt. Jedes Thema enthält drei Fragen.','Choisissez des thèmes ou jouez en mode mixte. Chaque thème contient trois questions.'],
    '🌈 Alles gemengd':['🌈 All mixed','🌈 Alles gemischt','🌈 Tout mélangé'],
    'Kies Categorieën (min. 1)':['Choose categories (min. 1)','Kategorien wählen (mind. 1)','Choisir les catégories (min. 1)'],
    'Alles aan/uit':['Select / deselect all','Alle an / aus','Tout cocher / décocher'],
    'Aantal Kaartjes (Tot 100)':['Number of cards (up to 100)','Anzahl Karten (bis 100)','Nombre de cartes (jusqu’à 100)'],
    '24 kaartjes':['24 cards','24 Karten','24 cartes'],
    'Spelers':['Players','Spieler','Joueurs'],
    'Min. 2 spelers':['Min. 2 players','Mind. 2 Spieler','Min. 2 joueurs'],
    'Spelers joinen via QR Koppel. Beheer deelnemers via de kamerknop.':['Players join through QR Connect. Manage them with the room button.','Spieler treten über QR bei. Verwalte sie über die Raumtaste.','Les joueurs rejoignent via le QR. Gérez-les avec le bouton du salon.'],
    'START SPEL 🚀':['START GAME 🚀','SPIEL STARTEN 🚀','LANCER LE JEU 🚀'],
    'SPEL':['GAME','SPIEL','JEU'],'🏆 Normaal':['🏆 Normal','🏆 Normal','🏆 Normal'],
    '🏆 Stand':['🏆 Scores','🏆 Stand','🏆 Scores'],
    '🎮 Alle Games Overzicht':['🎮 All games','🎮 Alle Spiele','🎮 Tous les jeux'],
    'Tik op een game om direct te spelen':['Tap a game to play','Tippe auf ein Spiel, um zu spielen','Touchez un jeu pour jouer'],
    'Sluiten':['Close','Schließen','Fermer'],'Sluiten ✕':['Close ✕','Schließen ✕','Fermer ✕'],
    'Spelregels':['Game rules','Spielregeln','Règles du jeu'],'?':['?','?','?'],
    '🏆 Tussenstand':['🏆 Standings','🏆 Zwischenstand','🏆 Classement'],
    'Scores Resetten':['Reset scores','Punkte zurücksetzen','Réinitialiser les scores'],
    'Top, verder! →':['Continue! →','Weiter! →','Continuer ! →'],
    '📱 Meer Telefoons Koppelen':['📱 Connect more phones','📱 Weitere Handys verbinden','📱 Connecter d’autres téléphones'],
    '🏠 Nieuwe kamer maken':['🏠 Create a room','🏠 Neuen Raum erstellen','🏠 Créer un salon'],
    'Jouw naam':['Your name','Dein Name','Votre nom'],'Jouw Naam':['Your name','Dein Name','Votre nom'],
    '🎮 Ik speel mee':['🎮 I am playing','🎮 Ich spiele mit','🎮 Je joue'],
    '👀 Ik kijk alleen':['👀 I am watching','👀 Ich schaue zu','👀 Je regarde'],
    'Kamer aanmaken':['Create room','Raum erstellen','Créer le salon'],
    '🔢 Of join een bestaande kamer':['🔢 Or join a room','🔢 Oder Raum beitreten','🔢 Ou rejoindre un salon'],
    'Deelnemen':['Join','Beitreten','Rejoindre'],
    '🚪 Kamer verlaten':['🚪 Leave room','🚪 Raum verlassen','🚪 Quitter le salon'],
    '👥 Spelers en kijkers in de kamer:':['👥 Players and viewers in the room:','👥 Spieler und Zuschauer im Raum:','👥 Joueurs et spectateurs dans le salon :'],
    'Nog geen extra telefoons gekoppeld.':['No other phones connected yet.','Noch keine weiteren Handys verbunden.','Aucun autre téléphone connecté.'],
    'Kies of je wilt meespelen of alleen op dit apparaat wilt meekijken.':['Choose whether to play or watch on this device.','Wähle, ob du auf diesem Gerät mitspielst oder zuschaust.','Choisissez de jouer ou de regarder sur cet appareil.'],
    'Meedoen met spel 🚀':['Join game 🚀','Mitspielen 🚀','Rejoindre le jeu 🚀'],
    'Alleen meekijken 👀':['Watch only 👀','Nur zuschauen 👀','Regarder seulement 👀'],
    'Volgende →':['Next →','Weiter →','Suivant →'],'Volgende':['Next','Weiter','Suivant'],
    'Nieuwe Ronde 🔄':['New round 🔄','Neue Runde 🔄','Nouvelle manche 🔄'],
    'Nieuw potje':['New game','Neues Spiel','Nouvelle partie'],
    'Uitleg':['Instructions','Erklärung','Explications'],'📖 Uitleg':['📖 Instructions','📖 Erklärung','📖 Explications'],
    'Gooi de dobbelsteen':['Roll the die','Würfeln','Lancer le dé'],
    '🎲 Gooi de dobbelsteen':['🎲 Roll the die','🎲 Würfeln','🎲 Lancer le dé'],
    'Jij bent aan de beurt!':['Your turn!','Du bist dran!','À vous de jouer !'],
    'Je kijkt alleen mee':['You are watching','Du schaust zu','Vous regardez'],
    'Jij bedient het bord':['You control the board','Du bedienst das Brett','Vous contrôlez le plateau'],
    'Beurt:':['Turn:','Am Zug:','Tour :'],'Aan de beurt:':['Current turn:','Am Zug:','À son tour :'],
    'CATEGORIE:':['CATEGORY:','KATEGORIE:','CATÉGORIE :'],'Categorie':['Category','Kategorie','Catégorie'],
    'Tik om je kaart te openen':['Tap to open your card','Tippe, um deine Karte zu öffnen','Touchez pour ouvrir votre carte'],
    'Open de kaart pas als je klaar bent':['Open the card when ready','Öffne die Karte, wenn du bereit bist','Ouvrez la carte quand vous êtes prêt'],
    'Tik om de naam weer te verbergen':['Tap to hide the name again','Tippe, um den Namen zu verbergen','Touchez pour masquer le nom'],
    'Raad het woord van vijf letters.':['Guess the five-letter word.','Errate das Wort mit fünf Buchstaben.','Devinez le mot de cinq lettres.'],
    'Volgende poging.':['Next attempt.','Nächster Versuch.','Essai suivant.'],
    'Dit weetje klopt.':['This fact is true.','Diese Aussage stimmt.','Cette information est vraie.'],
    'SPEL AFGELOPEN':['GAME OVER','SPIEL BEENDET','PARTIE TERMINÉE'],
    'Alle beschikbare vragen of kaarten zijn geweest.':['All available questions or cards have been used.','Alle verfügbaren Fragen oder Karten wurden verwendet.','Toutes les questions ou cartes disponibles ont été utilisées.'],
    'Er worden geen vragen herhaald in dit potje.':['Questions will not repeat in this game.','In dieser Runde werden keine Fragen wiederholt.','Les questions ne se répètent pas pendant cette partie.'],
    'Terug naar games':['Back to games','Zurück zu den Spielen','Retour aux jeux'],
    'Alleen in een kamer.':['Only in a room.','Nur im Raum.','Uniquement dans un salon.'],
    'Alleen op dit apparaat.':['Only on this device.','Nur auf diesem Gerät.','Uniquement sur cet appareil.'],
    'Waar':['True','Wahr','Vrai'],'Niet waar':['False','Falsch','Faux'],
    'Hoger':['Higher','Höher','Plus haut'],'Lager':['Lower','Niedriger','Plus bas'],
    'Start':['Start','Start','Départ'],'Normaal':['Normal','Normal','Normal'],'Extreem':['Extreme','Extrem','Extrême'],
    'Vraag':['Question','Frage','Question'],'Antwoord':['Answer','Antwort','Réponse'],
    'Quiz':['Quiz','Quiz','Quiz'],'Pesten':['Crazy Eights','Mau-Mau','Huit américain'],
    'Tafelruzie':['Tile Rummy','Rummikub','Rummikub'],'Airhockey':['Air hockey','Airhockey','Air hockey'],
    'Rommelgevecht':['Junk Battle','Gerümpelgefecht','Bataille de bazar'],
    'Letterpijn':['Letter Pain','Buchstabenschmerz','Douleur des lettres'],
    'Vraag Maar Raak!':['Ask Away!','Frag drauflos!','Posez la question !'],
    'Verboden Woord':['Forbidden Word','Verbotenes Wort','Mot interdit'],
    'Hersenspinsels':['Brain Twists','Gedankenspiele','Casse-tête'],
    'Wie Ben Ik?':['Who Am I?','Wer bin ich?','Qui suis-je ?'],
    'Wie Doe Ik Na?':['What Am I Acting?','Was spiele ich nach?','Qu’est-ce que j’imite ?'],
    'Bord van Issues':['Board of Issues','Problembrett','Plateau des défis'],
    'Blub Bijt':['Blub Bites','Blub beißt','Blub mord'],
    'Vierkant':['Square','Quadrat','Carré'],'Pionnenpijn':['Pawn Pain','Puppenschmerz','Douleur des pions'],
    'Kingsen':['Kings','Kings','Kings'],'Slokkenrit':['Sip Ride','Schluckfahrt','Café express'],
    'Hoger / Lager':['Higher / Lower','Höher / Niedriger','Plus haut / Plus bas'],
    'Nachtprooi':['Night Prey','Nachtbeute','Proie de la nuit'],
    'Kettingreactie Woorden':['Word Chain','Wortkette','Chaîne de mots'],
    'Raadje Draai':['Spin and Guess','Drehen und raten','Tournez et devinez'],
    'Kop of Munt':['Heads or Tails','Kopf oder Zahl','Pile ou face'],
    'Galgje':['Hangman','Galgenmännchen','Le pendu'],'Schaakspel':['Chess','Schach','Échecs'],
    '4 op een Rij':['Connect Four','Vier gewinnt','Puissance 4'],
    'Boter, Kaas & Eieren':['Tic-tac-toe','Tic-Tac-Toe','Morpion'],
    '300 Leuke Weetjes':['Fun Facts','Wissenswerte Fakten','Anecdotes amusantes'],
    'Woordenjacht':['Word Hunt','Wortjagd','Chasse aux mots'],
    'Dobbelkoorts':['Dice Fever','Würfelfieber','Fièvre des dés'],
    'De Dealer':['The Dealer','Der Geber','Le donneur']
  };
  const words={
    en:'APPLE BEACH BREAD CHAIR CLOUD DANCE DREAM EARTH FLAME GRAPE GREEN HEART HOUSE JUICE LIGHT MONEY MUSIC NIGHT OCEAN PAPER PARTY PEACH PIANO PLANT PLATE QUEEN RIVER SCORE SHEEP SHIRT SHORE SMILE SNAKE SPACE SPOON STONE STORM SUGAR TABLE TIGER TRAIN WATER WHEEL WORLD',
    de:'APFEL BIRNE BLUME BRIEF DRAHT FLUSS GABEL GRUEN HAARE HALLO HANDE HUNDE KATZE KERZE KLANG KLEID KRONE LAMPE LEBEN LICHT LIEBE NACHT OZEAN PFERD PLATZ REGEN SCHAF SCHUH STERN STUHL TASSE TISCH TRAUM VOGEL WOLKE WURST ZEBRA GARTEN SONNE WASSER FENSTER SCHMETTERLING',
    fr:'ARBRE AVION BANDE BLANC BRISE CHATS CHIEN COEUR DANSE FLEUR FORET FRUIT HERBE LAPIN LIVRE MAGIE MONDE NEIGE NUAGE OCEAN ORAGE PARIS PLAGE PORTE REINE ROUGE ROUTE TABLE TIGRE TRAIN VERTE VILLE RIVAGE CHATEAU MUSIQUE SOLEIL POMME JARDIN ETOILE'
  };
  const chemicalSymbols=new Set('H He Li C N O F Ne Na Mg P S Cl K Ca Fe Cu Ag Au'.split(' '));
  let lang='nl',pack={},lower=new Map(),request=0,previousFocus=null;
  const textMemory=new WeakMap(),attrMemory=new WeakMap(),loads=new Map();
  const attrs=['title','placeholder','aria-label'];
  const norm=s=>String(s??'').trim().replace(/\s+/g,' ');
  const isUpper=s=>/[A-ZÀ-ÖØ-Þ]/.test(s)&&s===s.toUpperCase();
  function lookup(s){
    if(chemicalSymbols.has(s))return s;
    const i=supported.indexOf(lang)-1;
    if(manual[s]&&i>=0)return manual[s][i];
    if(Object.prototype.hasOwnProperty.call(pack,s))return pack[s];
    const key=lower.get(s.toLocaleLowerCase('nl'));
    if(key){const v=manual[key]?manual[key][i]:pack[key];if(v)return isUpper(s)?v.toLocaleUpperCase(lang):v;}
    return null;
  }
  function quizQuestion(s){
    const t=(v,noun=false)=>{
      let result=lookup(v)||v;
      if(noun&&lang!=='de')result=result.charAt(0).toLocaleLowerCase(lang)+result.slice(1);
      return result;
    };
    const f=(en,de,fr)=>({en,de,fr})[lang];
    let m;
    if((m=/^Wat is de hoofdstad van (.+)\?$/.exec(s))){
      const n=t(m[1]);return f('What is the capital of '+n+'?','Was ist die Hauptstadt von '+n+'?','Quelle est la capitale de '+n+' ?');
    }
    if((m=/^Welke munteenheid wordt in (.+) gebruikt\?$/.exec(s))){
      const n=t(m[1]);return f('Which currency is used in '+n+'?','Welche Währung wird in '+n+' verwendet?','Quelle monnaie utilise-t-on dans le pays suivant : '+n+' ?');
    }
    if((m=/^Op welk werelddeel ligt (.+)\?$/.exec(s))){
      const n=t(m[1]);return f('Which continent is '+n+' in?','Auf welchem Kontinent liegt '+n+'?','Sur quel continent se trouve '+n+' ?');
    }
    if((m=/^Tot welke diergroep behoort de (.+)\?$/.exec(s))){
      const n=t(m[1],true);return f('Which animal group does the '+n+' belong to?','Zu welcher Tiergruppe gehört '+n+'?','À quel groupe appartient cet animal : '+n+' ?');
    }
    if((m=/^Hoeveel poten heeft de (.+)\?$/.exec(s))){
      const n=t(m[1],true);return f('How many legs does the '+n+' have?','Wie viele Beine hat '+n+'?','Combien de pattes a cet animal : '+n+' ?');
    }
    if((m=/^Hoeveelste planeet vanaf de zon is (.+)\?$/.exec(s))){
      const n=t(m[1]);return f('What is the position of '+n+' from the Sun?','Der wievielte Planet von der Sonne aus ist '+n+'?','À quelle position se trouve '+n+' à partir du Soleil ?');
    }
    if((m=/^Welke planeet komt direct na (.+)\?$/.exec(s))){
      const n=t(m[1]);return f('Which planet comes immediately after '+n+'?','Welcher Planet kommt direkt nach '+n+'?','Quelle planète vient juste après '+n+' ?');
    }
    if((m=/^Wat is het chemische symbool voor (.+)\?$/.exec(s))){
      const n=t(m[1],true);return f('What is the chemical symbol for '+n+'?','Was ist das chemische Symbol für '+n+'?','Quel est le symbole chimique de '+n+' ?');
    }
    if((m=/^Wat is het atoomnummer van (.+)\?$/.exec(s))){
      const n=t(m[1],true);return f('What is the atomic number of '+n+'?','Wie lautet die Ordnungszahl von '+n+'?','Quel est le numéro atomique de '+n+' ?');
    }
    if((m=/^Tot welke groep behoort (.+)\?$/.exec(s))){
      const n=t(m[1],true);return f('Which group does '+n+' belong to?','Zu welcher Gruppe gehört '+n+'?','À quel groupe appartient '+n+' ?');
    }
    if((m=/^Met welk land wordt (.+) vaak geassocieerd\?$/.exec(s))){
      const n=t(m[1],true);return f('Which country is '+n+' often associated with?','Mit welchem Land wird '+n+' oft in Verbindung gebracht?','À quel pays associe-t-on souvent '+n+' ?');
    }
    if((m=/^Welk ingrediënt hoort typisch bij (.+)\?$/.exec(s))){
      const n=t(m[1],true);return f('Which ingredient is typical of '+n+'?','Welche Zutat ist typisch für '+n+'?','Quel ingrédient est typique de '+n+' ?');
    }
    if((m=/^Hoeveel spelers staan er bij (.+) normaal per team tegelijk in het veld\?$/.exec(s))){
      const n=t(m[1],true);return f('How many players are normally on the field per team in '+n+'?','Wie viele Spieler stehen beim '+n+' normalerweise pro Team auf dem Feld?','Combien de joueurs par équipe sont normalement sur le terrain au '+n+' ?');
    }
    if((m=/^Wat gebruik je bij (.+)\?$/.exec(s))){
      const n=t(m[1]);return f('What do you use to play '+n+'?','Was benutzt man bei '+n+'?','Qu’utilise-t-on pour jouer à '+n+' ?');
    }
    if((m=/^Wat is het doel van (.+)\?$/.exec(s))){
      const n=t(m[1]);return f('What is the goal of '+n+'?','Was ist das Ziel von '+n+'?','Quel est le but de '+n+' ?');
    }
    return null;
  }
  function translate(value,depth=0){
    const raw=String(value??''),s=norm(raw);if(lang==='nl'||!s)return raw;
    let result=quizQuestion(s)||lookup(s)||window.GameLanguageMessages?.translate(s,lang,lookup,playerName),m;
    if(!result&&depth<2){
      if((m=/^SPEEL (.+)$/i.exec(s))){
        result=({en:'PLAY ',de:'SPIELEN: ',fr:'JOUER À '})[lang]+translate(m[1],depth+1).toLocaleUpperCase(lang);
      }else if((m=/^(\d+\/\d+\s*•\s*)(.+)$/.exec(s))){
        result=m[1]+translate(m[2],depth+1);
      }else if((m=/^Het juiste weetje is:\s*(.+)$/i.exec(s))){
        result=({en:'The correct fact is: ',de:'Die richtige Aussage ist: ',fr:'La bonne réponse est : '})[lang]+translate(m[1],depth+1);
      }else if((m=/^De hoofdstad van (.+) is (.+)\.$/i.exec(s))){
        const a=translate(m[1],depth+1),b=translate(m[2],depth+1);
        result=({en:'The capital of '+a+' is '+b+'.',de:'Die Hauptstadt von '+a+' ist '+b+'.',fr:'La capitale de '+a+' est '+b+'.'})[lang];
      }else if((m=/^(Beurt|Aan de beurt|CATEGORIE):\s*(.+)$/i.exec(s))){
        result=(lookup(m[1]+':')||m[1]+':')+' '+(m[1].toLowerCase()==='categorie'?translate(m[2],depth+1):m[2]);
      }else if((m=/^(.+) is aan de beurt[!.]?$/i.exec(s))){
        result=({en:m[1]+"'s turn",de:m[1]+' ist dran',fr:'Au tour de '+m[1]})[lang];
      }else if((m=/^Jouw woord: (.+)$/i.exec(s))){
        result=({en:'Your word: ',de:'Dein Wort: ',fr:'Votre mot : '})[lang]+m[1];
      }else if((m=/^(\d+) kaartjes$/i.exec(s))){
        result=m[1]+({en:' cards',de:' Karten',fr:' cartes'})[lang];
      }else{
        const deco=/^([^\p{L}\p{N}]+)(.+)$/u.exec(s);
        if(deco){const t=lookup(deco[2]);if(t)result=deco[1]+t;}
      }
    }
    if(!result)return raw;
    return (raw.match(/^\s*/)||[''])[0]+result+(raw.match(/\s*$/)||[''])[0];
  }
  function ignored(el){return !el||Boolean(el.closest('script,style,svg,[data-language-ui],[data-language-literal],[contenteditable="true"]'));}
  function playerName(s){try{return typeof state!=='undefined'&&state.players?.some(p=>p.name===norm(s));}catch(_){return false;}}
  function localizeText(n){
    if(ignored(n.parentElement)||n.parentElement.closest('textarea,input'))return;
    const value=n.nodeValue||'',old=textMemory.get(n);
    const original=old&&value===old.rendered?old.original:value;
    const rendered=playerName(original)?original:translate(original);
    textMemory.set(n,{original,rendered});if(value!==rendered)n.nodeValue=rendered;
  }
  function localizeAttr(el,attr){
    if(ignored(el)||!el.hasAttribute(attr))return;
    const value=el.getAttribute(attr),record=attrMemory.get(el)||{};
    const old=record[attr],original=old&&value===old.rendered?old.original:value;
    const rendered=translate(original);record[attr]={original,rendered};attrMemory.set(el,record);
    if(value!==rendered)el.setAttribute(attr,rendered);
  }
  function applyTree(root){
    if(root.nodeType===3){localizeText(root);return;}
    if(root.nodeType!==1||ignored(root))return;
    attrs.forEach(a=>localizeAttr(root,a));
    root.querySelectorAll('[title],[placeholder],[aria-label]').forEach(el=>attrs.forEach(a=>localizeAttr(el,a)));
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
    while((n=walker.nextNode()))localizeText(n);
  }
  function textNodes(root){
    const out=[],walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
    while((n=walker.nextNode()))out.push(n);return out;
  }
  function restoreClone(source,clone){
    const a=textNodes(source),b=textNodes(clone);
    a.forEach((n,i)=>{const rec=textMemory.get(n);if(rec&&b[i]&&n.nodeValue===rec.rendered)b[i].nodeValue=rec.original;});
    const selector='[title],[placeholder],[aria-label]';
    const sa=[source,...source.querySelectorAll(selector)],sb=[clone,...clone.querySelectorAll(selector)];
    sa.forEach((el,i)=>{const rec=attrMemory.get(el);if(!rec||!sb[i])return;
      for(const attr of attrs)if(rec[attr]&&el.getAttribute(attr)===rec[attr].rendered)sb[i].setAttribute(attr,rec[attr].original);
    });
  }
  function originalText(el){
    if(!el)return '';
    return textNodes(el).map(n=>{const r=textMemory.get(n);return r&&n.nodeValue===r.rendered?r.original:n.nodeValue;}).join('');
  }
  function loadPack(code){
    if(code==='nl')return Promise.resolve({});
    if(window.GameLanguagePacks?.[code])return Promise.resolve(window.GameLanguagePacks[code]);
    if(loads.has(code))return loads.get(code);
    const promise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=new URL('languages/'+code+'.js?v=20261220-1',base).href;
      script.onload=()=>{script.remove();window.GameLanguagePacks?.[code]?resolve(window.GameLanguagePacks[code]):reject(Error('Leeg taalbestand'));};
      script.onerror=()=>{script.remove();reject(Error('Taalbestand ontbreekt'));};document.head.append(script);
    }).catch(err=>{loads.delete(code);throw err;});
    loads.set(code,promise);return promise;
  }
  function updatePicker(){
    const t=labels[lang];
    document.querySelectorAll('[data-language-button]').forEach(el=>{el.textContent='🌐 '+t[0];});
    document.getElementById('language-title').textContent=t[1];
    document.getElementById('language-hint').textContent=t[2];
    document.getElementById('language-close').textContent=t[5];
    document.querySelectorAll('[data-language-choice]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.languageChoice===lang)));
  }
  function closePicker(){document.getElementById('language-picker').classList.remove('open');previousFocus?.focus();previousFocus=null;}
  function openPicker(){
    previousFocus=document.activeElement;document.getElementById('language-status').textContent='';
    document.getElementById('language-picker').classList.add('open');
    document.querySelector('[data-language-choice="'+lang+'"]')?.focus();
  }
  async function select(code,persist=true){
    if(!supported.includes(code))return false;
    const id=++request,status=document.getElementById('language-status');if(status)status.textContent=labels[lang][3];
    try{
      const data=await loadPack(code);if(id!==request)return false;
      lang=code;pack=data;lower=new Map();
      Object.keys({...manual,...pack}).forEach(k=>{const low=k.toLocaleLowerCase('nl');if(!lower.has(low))lower.set(low,k);});
      document.documentElement.lang=lang;
      if(persist)try{localStorage.setItem('partyGameLanguage',lang);}catch(_){}
      applyTree(document.body);updatePicker();if(status)status.textContent='';if(persist)closePicker();return true;
    }catch(error){
      if(id===request&&status)status.textContent=labels[lang][4];console.warn('Taalbestand laden mislukt',error);return false;
    }
  }
  const secretWords = [
    [
      "Strandfeest",
      "Beach party",
      "Strandparty",
      "Fête à la plage"
    ],
    [
      "Karaoke",
      "Karaoke",
      "Karaoke",
      "Karaoké"
    ],
    [
      "Nachtbus",
      "Night bus",
      "Nachtbus",
      "Bus de nuit"
    ],
    [
      "Kapsalon",
      "Kapsalon",
      "Kapsalon",
      "Kapsalon"
    ],
    [
      "Snorkelen",
      "Snorkeling",
      "Schnorcheln",
      "Plongée en apnée"
    ],
    [
      "Vuurwerk",
      "Fireworks",
      "Feuerwerk",
      "Feux d’artifice"
    ],
    [
      "Camping",
      "Camping",
      "Camping",
      "Camping"
    ],
    [
      "Cocktail",
      "Cocktail",
      "Cocktail",
      "Cocktail"
    ],
    [
      "Pretpark",
      "Theme park",
      "Freizeitpark",
      "Parc d’attractions"
    ],
    [
      "Pannenkoek",
      "Pancake",
      "Pfannkuchen",
      "Crêpe"
    ],
    [
      "Sneeuwpop",
      "Snowman",
      "Schneemann",
      "Bonhomme de neige"
    ],
    [
      "Picknick",
      "Picnic",
      "Picknick",
      "Pique-nique"
    ]
  ];
  function displayWord(word){const row=secretWords.find(r=>r[0].toLowerCase()===String(word||'').toLowerCase());return row&&lang!=='nl'?row[supported.indexOf(lang)]:word;}
  function wordList(kind,fallback){
    if(lang==='nl'||!words[lang])return fallback;
    const list=words[lang].split(' ');
    if(kind==='lingo')return list.filter(w=>/^[A-Z]{5}$/.test(w));
    if(kind==='galgje')return list.filter(w=>/^[A-Z]{5,14}$/.test(w));
    return fallback;
  }
  window.GameLanguage={openPicker,closePicker,select,translate,restoreClone,originalText,wordList,displayWord,current:()=>lang};
  function init(){
    document.querySelectorAll('[data-language-button]').forEach(el=>el.addEventListener('click',e=>{e.stopPropagation();openPicker();}));
    document.querySelectorAll('[data-language-choice]').forEach(el=>el.addEventListener('click',()=>select(el.dataset.languageChoice)));
    document.getElementById('language-close').addEventListener('click',closePicker);
    document.getElementById('language-picker').addEventListener('click',e=>{if(e.target.id==='language-picker')closePicker();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('language-picker').classList.contains('open'))closePicker();});
    updatePicker();
    new MutationObserver(records=>{
      for(const r of records){
        if(r.type==='characterData')localizeText(r.target);
        else if(r.type==='attributes')localizeAttr(r.target,r.attributeName);
        else for(const n of r.addedNodes)applyTree(n);
      }
    }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
    let saved='nl';try{saved=localStorage.getItem('partyGameLanguage')||'nl';}catch(_){}
    if(saved!=='nl'&&supported.includes(saved))select(saved,false);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
