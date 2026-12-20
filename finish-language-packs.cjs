/* Corrigeer losse namen en quizantwoorden na de automatische vertaling. */
const fs=require('node:fs'),path=require('node:path');
const countries=JSON.parse(fs.readFileSync('countries-source.json','utf8'));
const terms={};
for(const c of countries){
  const nl=c.translations?.nld?.common,en=c.name?.common,de=c.translations?.deu?.common,fr=c.translations?.fra?.common;
  if(nl&&en&&de&&fr)terms[nl]=[en,de,fr];
}
const rows=`Nederland|Netherlands|Niederlande|Pays-Bas
België|Belgium|Belgien|Belgique
Duitsland|Germany|Deutschland|Allemagne
Frankrijk|France|Frankreich|France
Verenigd Koninkrijk|United Kingdom|Vereinigtes Königreich|Royaume-Uni
Verenigde Staten|United States|Vereinigte Staaten|États-Unis
Zuid-Korea|South Korea|Südkorea|Corée du Sud
Nieuw-Zeeland|New Zealand|Neuseeland|Nouvelle-Zélande
Berlijn|Berlin|Berlin|Berlin
Parijs|Paris|Paris|Paris
Londen|London|London|Londres
Wenen|Vienna|Wien|Vienne
Rome|Rome|Rom|Rome
Praag|Prague|Prag|Prague
Moskou|Moscow|Moskau|Moscou
Peking|Beijing|Peking|Pékin
Tokio|Tokyo|Tokio|Tokyo
Seoel|Seoul|Seoul|Séoul
Athene|Athens|Athen|Athènes
Warschau|Warsaw|Warschau|Varsovie
Kopenhagen|Copenhagen|Kopenhagen|Copenhague
Boedapest|Budapest|Budapest|Budapest
Brussel|Brussels|Brüssel|Bruxelles
Boekarest|Bucharest|Bukarest|Bucarest
Olifant|Elephant|Elefant|Éléphant
Giraf|Giraffe|Giraffe|Girafe
Dolfijn|Dolphin|Delfin|Dauphin
IJsbeer|Polar bear|Eisbär|Ours polaire
Reuzenpanda|Giant panda|Riesenpanda|Panda géant
Cheeta|Cheetah|Gepard|Guépard
Zebra|Zebra|Zebra|Zèbre
Kameel|Camel|Kamel|Chameau
Neushoorn|Rhinoceros|Nashorn|Rhinocéros
Leeuw|Lion|Löwe|Lion
Tijger|Tiger|Tiger|Tigre
Wolf|Wolf|Wolf|Loup
Konijn|Rabbit|Kaninchen|Lapin
Egel|Hedgehog|Igel|Hérisson
Pinguïn|Penguin|Pinguin|Pingouin
Struisvogel|Ostrich|Strauß|Autruche
Uil|Owl|Eule|Hibou
Flamingo|Flamingo|Flamingo|Flamant rose
Krokodil|Crocodile|Krokodil|Crocodile
Landschildpad|Tortoise|Landschildkröte|Tortue terrestre
Slang|Snake|Schlange|Serpent
Haai|Shark|Hai|Requin
Goudvis|Goldfish|Goldfisch|Poisson rouge
Honingbij|Honey bee|Honigbiene|Abeille mellifère
Vlinder|Butterfly|Schmetterling|Papillon
Spin|Spider|Spinne|Araignée
Mercurius|Mercury|Merkur|Mercure
Venus|Venus|Venus|Vénus
Aarde|Earth|Erde|Terre
Mars|Mars|Mars|Mars
Jupiter|Jupiter|Jupiter|Jupiter
Saturnus|Saturn|Saturn|Saturne
Uranus|Uranus|Uranus|Uranus
Neptunus|Neptune|Neptun|Neptune
Waterstof|Hydrogen|Wasserstoff|Hydrogène
Helium|Helium|Helium|Hélium
Lithium|Lithium|Lithium|Lithium
Koolstof|Carbon|Kohlenstoff|Carbone
Stikstof|Nitrogen|Stickstoff|Azote
Zuurstof|Oxygen|Sauerstoff|Oxygène
Fluor|Fluorine|Fluor|Fluor
Neon|Neon|Neon|Néon
Natrium|Sodium|Natrium|Sodium
Magnesium|Magnesium|Magnesium|Magnésium
Fosfor|Phosphorus|Phosphor|Phosphore
Zwavel|Sulfur|Schwefel|Soufre
Chloor|Chlorine|Chlor|Chlore
Kalium|Potassium|Kalium|Potassium
Calcium|Calcium|Calcium|Calcium
IJzer|Iron|Eisen|Fer
Koper|Copper|Kupfer|Cuivre
Zilver|Silver|Silber|Argent
Goud|Gold|Gold|Or
Viool|Violin|Violine|Violon
Altviool|Viola|Bratsche|Alto
Cello|Cello|Cello|Violoncelle
Contrabas|Double bass|Kontrabass|Contrebasse
Gitaar|Guitar|Gitarre|Guitare
Harp|Harp|Harfe|Harpe
Piano|Piano|Klavier|Piano
Dwarsfluit|Flute|Querflöte|Flûte traversière
Klarinet|Clarinet|Klarinette|Clarinette
Trompet|Trumpet|Trompete|Trompette
Trombone|Trombone|Posaune|Trombone
Drumstel|Drum kit|Schlagzeug|Batterie
Pizza|Pizza|Pizza|Pizza
Sushi|Sushi|Sushi|Sushi
Paella|Paella|Paella|Paella
Taco|Taco|Taco|Taco
Croissant|Croissant|Croissant|Croissant
Moussaka|Moussaka|Moussaka|Moussaka
Goulash|Goulash|Gulasch|Goulasch
Bibimbap|Bibimbap|Bibimbap|Bibimbap
Pad thai|Pad Thai|Pad Thai|Pad thaï
Poutine|Poutine|Poutine|Poutine
Ceviche|Ceviche|Ceviche|Ceviche
Aardappelpierogi|Potato pierogi|Kartoffelpierogi|Pierogi aux pommes de terre
Voetbal|Football|Fußball|Football
Basketbal|Basketball|Basketball|Basket-ball
Volleybal|Volleyball|Volleyball|Volley-ball
Handbal|Handball|Handball|Handball
Veldhockey|Field hockey|Feldhockey|Hockey sur gazon
IJshockey|Ice hockey|Eishockey|Hockey sur glace
Rugby union|Rugby union|Rugby Union|Rugby à XV
Waterpolo|Water polo|Wasserball|Water-polo
Baseball|Baseball|Baseball|Baseball
Softbal|Softball|Softball|Softball
Korfbal|Korfball|Korfball|Korfbal
Lacrosse (heren veld)|Men's field lacrosse|Feldlacrosse der Herren|Lacrosse masculin sur terrain
Schaken|Chess|Schach|Échecs
Dammen|Draughts|Dame|Jeu de dames
Backgammon|Backgammon|Backgammon|Backgammon
Tafelruzie|Rummikub|Rummikub|Rummikub
Monopoly|Monopoly|Monopoly|Monopoly
Scrabble|Scrabble|Scrabble|Scrabble
Domino|Dominoes|Domino|Dominos
Poker|Poker|Poker|Poker
Go|Go|Go|Go
Mahjong|Mahjong|Mahjong|Mahjong
Yahtzee|Yahtzee|Kniffel|Yam's
Memory|Memory|Memory|Memory
Ja|Yes|Ja|Oui
Nee|No|Nein|Non
Sirius|Sirius|Sirius|Sirius
Europa|Europe|Europa|Europe
Azië|Asia|Asien|Asie
Afrika|Africa|Afrika|Afrique
Oceanië|Oceania|Ozeanien|Océanie
Noord-Amerika|North America|Nordamerika|Amérique du Nord
Zuid-Amerika|South America|Südamerika|Amérique du Sud`;
for(const line of rows.trim().split('\n')){
  const [nl,en,de,fr]=line.split('|');if(nl&&en&&de&&fr)terms[nl]=[en,de,fr];
}
for(const [i,lang] of ['en','de','fr'].entries()){
  const file=path.join('languages',lang+'.js'),text=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  const prefix='(window.GameLanguagePacks=window.GameLanguagePacks||{})['+JSON.stringify(lang)+']=';
  if(!text.startsWith(prefix)||!text.endsWith(';\n'))throw Error('Onverwacht taalbestand '+file);
  const pack=JSON.parse(text.slice(prefix.length,-2));
  for(const [nl,translations] of Object.entries(terms))pack[nl]=translations[i];
  fs.writeFileSync(file,prefix+JSON.stringify(pack)+';\n','utf8');
}
console.log('Naam- en quiztermen gecontroleerd.');
