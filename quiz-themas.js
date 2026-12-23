(function quizLibrary(){
  const themes=[];
  const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const rows=s=>s.trim().split('\n').map(l=>l.trim().split('|'));
  function question(q,answer,pool){
    const choices=[...new Set(pool.map(String).filter(x=>x!==String(answer)))];
    if(choices.length<3)throw Error('Te weinig antwoordopties: '+q);
    return {q,answer:String(answer),distractors:choices};
  }
  function group(key,icon,items,build){
    items.forEach((r,i)=>themes.push({id:key+'-'+i,name:r[0],icon,group:key,questions:build(r,items)}));
  }
  const countries=rows(`
Nederland|Amsterdam|euro|Europa
België|Brussel|euro|Europa
Duitsland|Berlijn|euro|Europa
Frankrijk|Parijs|euro|Europa
Spanje|Madrid|euro|Europa
Italië|Rome|euro|Europa
Portugal|Lissabon|euro|Europa
Oostenrijk|Wenen|euro|Europa
Ierland|Dublin|euro|Europa
Verenigd Koninkrijk|Londen|Britse pond|Europa
Noorwegen|Oslo|Noorse kroon|Europa
Zweden|Stockholm|Zweedse kroon|Europa
Denemarken|Kopenhagen|Deense kroon|Europa
Polen|Warschau|zloty|Europa
Tsjechië|Praag|Tsjechische kroon|Europa
Zwitserland|Bern|Zwitserse frank|Europa
IJsland|Reykjavik|IJslandse kroon|Europa
Finland|Helsinki|euro|Europa
Griekenland|Athene|euro|Europa
Kroatië|Zagreb|euro|Europa
Japan|Tokio|yen|Azië
China|Peking|yuan|Azië
India|New Delhi|Indiase roepie|Azië
Thailand|Bangkok|baht|Azië
Zuid-Korea|Seoel|won|Azië
Canada|Ottawa|Canadese dollar|Noord-Amerika
Verenigde Staten|Washington D.C.|Amerikaanse dollar|Noord-Amerika
Mexico|Mexico-Stad|Mexicaanse peso|Noord-Amerika
Brazilië|Brasília|real|Zuid-Amerika
Argentinië|Buenos Aires|Argentijnse peso|Zuid-Amerika
Australië|Canberra|Australische dollar|Oceanië
Nieuw-Zeeland|Wellington|Nieuw-Zeelandse dollar|Oceanië
Egypte|Caïro|Egyptische pond|Afrika
Kenia|Nairobi|Keniaanse shilling|Afrika
Marokko|Rabat|Marokkaanse dirham|Afrika`);
  group('landen','🌍',countries,(r,all)=>[
    question('Wat is de hoofdstad van '+r[0]+'?',r[1],all.map(x=>x[1])),
    question('Welke munteenheid wordt in '+r[0]+' gebruikt?',r[2],all.map(x=>x[2])),
    question('Op welk werelddeel ligt '+r[0]+'?',r[3],all.map(x=>x[3]))
  ]);
  const animals=rows(`
Olifant|zoogdier|4|heeft een slurf
Giraf|zoogdier|4|heeft een opvallend lange nek
Dolfijn|zoogdier|0|is een zeezoogdier dat vaak springt en echolocatie gebruikt
IJsbeer|zoogdier|4|heeft een witte vacht en leeft rond de Noordpool
Reuzenpanda|zoogdier|4|heeft zwarte oogvlekken en eet veel bamboe
Cheeta|zoogdier|4|heeft donkere traanstrepen langs zijn ogen
Zebra|zoogdier|4|heeft zwarte en witte strepen
Kameel|zoogdier|4|heeft een of twee bulten
Neushoorn|zoogdier|4|heeft een of twee hoorns op de neus
Leeuw|zoogdier|4|heeft bij de mannetjes vaak manen
Tijger|zoogdier|4|heeft meestal een oranje vacht met zwarte strepen
Wolf|zoogdier|4|leeft vaak in een roedel en huilt naar soortgenoten
Konijn|zoogdier|4|heeft lange oren en graaft vaak holen
Egel|zoogdier|4|heeft stekels en rolt zich bij gevaar op
Pinguïn|vogel|2|is een niet-vliegende zeevogel met zwemvleugels
Struisvogel|vogel|2|is een grote loopvogel uit Afrika
Uil|vogel|2|heeft grote naar voren gerichte ogen en jaagt vaak 's nachts
Flamingo|vogel|2|heeft een roze verenkleed en een gekromde snavel
Krokodil|reptiel|4|heeft krachtige kaken en leeft vaak in zoet water
Landschildpad|reptiel|4|draagt een hard schild op zijn rug
Slang|reptiel|0|heeft een lang lichaam zonder poten en een gespleten tong
Haai|vis|0|heeft een skelet dat grotendeels uit kraakbeen bestaat
Goudvis|vis|0|wordt vaak als oranje aquariumvis gehouden
Honingbij|insect|6|maakt in een bijenvolk honing
Vlinder|insect|6|begint zijn leven als rups en krijgt geschubde vleugels
Spin|spinachtige|8|heeft acht poten en behoort tot de spinachtigen`);
  const animalGroups=['zoogdier','vogel','reptiel','vis','insect','spinachtige'];
  group('dieren','🐾',animals,(r,all)=>[
    question('Tot welke diergroep behoort de '+r[0].toLowerCase()+'?',r[1],animalGroups),
    question('Hoeveel poten heeft de '+r[0].toLowerCase()+'?',r[2],['0','2','4','6','8']),
    question('Welk dier '+r[3]+'?',r[0],all.map(x=>x[0]))
  ]);
  const planets=rows(`
Mercurius|1|staat het dichtst bij de zon|Venus
Venus|2|heeft een zeer hete atmosfeer met veel koolstofdioxide|Aarde
Aarde|3|is de enige planeet waarvan we zeker weten dat er leven is|Mars
Mars|4|staat bekend als de rode planeet|Jupiter
Jupiter|5|heeft de Grote Rode Vlek|Saturnus
Saturnus|6|heeft het bekendste uitgebreide ringenstelsel|Uranus
Uranus|7|draait bijna op zijn zij|Neptunus
Neptunus|8|is de buitenste van de acht planeten|`);
  group('planeten','🪐',planets,(r,all)=>[
    question('Hoeveelste planeet vanaf de zon is '+r[0]+'?',r[1],['1','2','3','4','5','6','7','8']),
    question('Welke planeet '+r[2]+'?',r[0],all.map(x=>x[0])),
    r[3]?question('Welke planeet komt direct na '+r[0]+'?',r[3],all.map(x=>x[0])):
      question('Welke planeet staat direct voor Neptunus?', 'Uranus',all.map(x=>x[0]))
  ]);
  const elements=rows(`
Waterstof|H|1|ander niet-metaal
Helium|He|2|edelgas
Lithium|Li|3|alkalimetaal
Koolstof|C|6|ander niet-metaal
Stikstof|N|7|ander niet-metaal
Zuurstof|O|8|ander niet-metaal
Fluor|F|9|halogeen
Neon|Ne|10|edelgas
Natrium|Na|11|alkalimetaal
Magnesium|Mg|12|aardalkalimetaal
Fosfor|P|15|ander niet-metaal
Zwavel|S|16|ander niet-metaal
Chloor|Cl|17|halogeen
Kalium|K|19|alkalimetaal
Calcium|Ca|20|aardalkalimetaal
IJzer|Fe|26|overgangsmetaal
Koper|Cu|29|overgangsmetaal
Zilver|Ag|47|overgangsmetaal
Goud|Au|79|overgangsmetaal`);
  group('elementen','⚛️',elements,(r,all)=>[
    question('Wat is het chemische symbool voor '+r[0].toLowerCase()+'?',r[1],all.map(x=>x[1])),
    question('Wat is het atoomnummer van '+r[0].toLowerCase()+'?',r[2],all.map(x=>x[2])),
    question('Tot welke groep behoort '+r[0].toLowerCase()+'?',r[3],['ander niet-metaal','edelgas','alkalimetaal','aardalkalimetaal','halogeen','overgangsmetaal'])
  ]);
  const instruments=rows(`
Viool|strijkinstrument|strijkstok|is het kleine hoge strijkinstrument dat je vaak onder de kin houdt
Altviool|strijkinstrument|strijkstok|lijkt op een viool en is doorgaans een kwint lager gestemd
Cello|strijkinstrument|strijkstok|wordt zittend tussen de knieën bespeeld
Contrabas|strijkinstrument|strijkstok|is de grootste van de gebruikelijke strijkinstrumenten
Gitaar|tokkelinstrument|plectrum|heeft in de standaarduitvoering zes snaren en een hals met frets
Harp|tokkelinstrument|vingers|heeft vele snaren die aan een groot frame gespannen zijn
Piano|toetsinstrument|toetsen|heeft hamertjes die snaren aanslaan als je de toetsen indrukt
Dwarsfluit|blaasinstrument|lucht over een blaasopening|wordt dwars gehouden en over een opening aangeblazen
Klarinet|blaasinstrument|een enkel riet en lucht|heeft meestal een enkel riet op het mondstuk
Trompet|blaasinstrument|lippen in een mondstuk|heeft meestal drie ventielen en een hoge koperklank
Trombone|blaasinstrument|lippen in een mondstuk|heeft meestal een uitschuifbare schuif
Drumstel|slagwerkinstrument|drumstokken|bestaat onder meer uit trommels en bekkens`);
  group('muziek','🎵',instruments,(r,all)=>[
    question('Tot welke instrumentgroep hoort de '+r[0].toLowerCase()+'?',r[1],['strijkinstrument','tokkelinstrument','toetsinstrument','blaasinstrument','slagwerkinstrument']),
    question('Waarmee bespeel je een '+r[0].toLowerCase()+' doorgaans?',r[2],all.map(x=>x[2])),
    question('Welk instrument '+r[3]+'?',r[0],all.map(x=>x[0]))
  ]);
  const dishes=rows(`
Pizza|Italië|tomaat|een platte ronde bodem met beleg in de oven
Sushi|Japan|rijst|rijst met azijn, vaak met nori of vis
Paella|Spanje|rijst|een rijstgerecht uit Valencia dat in een brede pan wordt bereid
Taco|Mexico|tortilla|een gevulde tortilla die je dubbelvouwt
Croissant|Frankrijk|boter|een luchtig halvemaanvormig bladerdeegbroodje
Moussaka|Griekenland|aubergine|een ovenschotel met aubergine en vaak een witte saus
Goulash|Hongarije|paprikapoeder|een kruidige stoofsoep of stoofschotel met paprika
Bibimbap|Zuid-Korea|rijst|een Koreaanse rijstkom met verschillende toppings
Pad thai|Thailand|rijstnoedels|een Thais roerbakgerecht met rijstnoedels
Poutine|Canada|frieten|een Canadees gerecht met frieten, kaaskorrels en jus
Ceviche|Peru|limoensap|een gerecht van vis die in citrus wordt gemarineerd
Aardappelpierogi|Polen|aardappel|gevulde deegkussentjes met onder meer aardappel`);
  const foodAlternatives=['boter','aardappel','limoensap','paprikapoeder','rijst','rijstnoedels','frieten','tortilla','aubergine','tomaat'];
  group('gerechten','🍽️',dishes,(r,all)=>[
    question('Met welk land wordt '+r[0].toLowerCase()+' vaak geassocieerd?',r[1],all.map(x=>x[1])),
    question('Welk ingrediënt hoort typisch bij '+r[0].toLowerCase()+'?',r[2],foodAlternatives),
    question('Welk gerecht past bij deze omschrijving: '+r[3]+'?',r[0],all.map(x=>x[0]))
  ]);
  const sports=rows(`
Voetbal|11|buitenspel|een strafbare positie van een aanvaller op het moment van spelen van de bal|strafschop|een directe vrije trap vanaf de strafschopstip
Basketbal|5|dribbel|het stuiteren van de bal tijdens het lopen|slam dunk|een worp waarbij de bal van bovenaf door de ring wordt gedrukt
Volleybal|6|blok|het afweren van een aanval direct bij het net|ace|een service die direct een punt oplevert
Handbal|7|zevenmeterworp|een strafworp vanaf zeven meter|pivotspeler|een aanvaller die vaak dicht bij de zesmeterlijn staat
Veldhockey|11|strafcorner|een speciale hoekslag na bepaalde overtredingen van de verdediging|shoot-out|een één-tegen-één poging tegen de keeper
IJshockey|6|puck|de schijf die over het ijs wordt gespeeld|powerplay|een periode met numeriek voordeel na een tijdstraf
Rugby union|15|try|het drukken van de bal in het doelgebied van de tegenstander|scrum|een geordende hervatting waarbij de voorwaartsen tegenover elkaar binden
Waterpolo|7|man-meer|een aanval met tijdelijk een speler extra|waterpolobal|de speciaal voor deze zwemsport gemaakte bal
Baseball|9|homerun|een slag die de slagman alle honken laat ronden en scoren|strike-out|het uitgaan van een slagman na drie slagballen
Softbal|9|pitcher|de speler die de bal naar de slagman werpt|bunt|een korte gecontroleerde slag waarbij de knuppel wordt voorgehouden
Korfbal|8|doorloopbal|een doelpoging na een loopactie richting de korf|strafworp|een vrije doelpoging vanaf de strafworpstip
Lacrosse (heren veld)|10|face-off|de start of hervatting waarbij twee spelers om de bal strijden|crosse|de stick met een netje waarmee je de bal vangt`);
  group('teamsport','🏅',sports,(r,all)=>[
    question('Hoeveel spelers staan er bij '+r[0]+' normaal per team tegelijk in het veld?',r[1],['5','6','7','8','9','10','11','15']),
    question('Welke term bij '+r[0]+' betekent '+r[3]+'?',r[2],all.flatMap(x=>[x[2],x[4]])),
    question('Welke term bij '+r[0]+' betekent '+r[5]+'?',r[4],all.flatMap(x=>[x[2],x[4]]))
  ]);
  const games=rows(`
Schaken|schaakstukken|de koning van de tegenstander mat zetten|een koning die door de dame en andere stukken kan worden geholpen
Dammen|damstenen|alle stenen van de tegenstander slaan of blokkeren|schijven die diagonaal over donkere velden bewegen
Backgammon|speelschijven en dobbelstenen|je schijven als eerste van het bord halen|een bord met 24 smalle punten
Tafelruzie|genummerde tegels|geldige reeksen en groepen maken en je rek leegspelen|tegels met waarden van 1 tot 13 in vier kleuren
Monopoly|speelgeld en stratenkaarten|als laatste financieel overeind blijven|straten kopen en huur ontvangen
Scrabble|letterstenen|woorden vormen voor zoveel mogelijk punten|letters op een kruiswoordachtig bord leggen
Domino|dominostenen|stenen met gelijke aantallen ogen aan elkaar leggen|rechthoekige stenen met twee helften
Poker|speelkaarten en fiches|een pot winnen met een sterke hand of door anderen te laten passen|inzetten en bluffen met speelkaarten
Go|zwarte en witte stenen|meer gebied omsluiten dan de tegenstander|stenen op kruispunten van een rooster plaatsen
Mahjong|mahjongtegels|een geldige hand van combinaties vormen|tegels met onder meer bamboe, cirkels en tekens
Yahtzee|vijf dobbelstenen|scoorcombinaties op een scoreblad vullen|vijf gelijke ogen leveren een speciale combinatie op
Memory|paren afbeeldingkaarten|zo veel mogelijk gelijke paren vinden|twee omgedraaide kaarten op gelijke afbeeldingen vergelijken`);
  group('spellen','🎲',games,(r,all)=>[
    question('Welk spel past bij deze omschrijving: '+r[3]+'?',r[0],all.map(x=>x[0])),
    question('Wat gebruik je bij '+r[0]+'?',r[1],all.map(x=>x[1])),
    question('Wat is het doel van '+r[0]+'?',r[2],all.map(x=>x[2]))
  ]);
  window.QUIZ_THEMES=themes;
  window.makeQuizQuestions=(selected=[],limit=12)=>{
    const allowed=new Set(selected);
    // Het gekozen onderwerp (zoals 'harp') kan het antwoord zijn. Deel alleen de categorie.
    const pool=themes.filter(t=>!allowed.size||allowed.has(t.id)).flatMap(t=>t.questions.map(q=>({...q,theme:t.group,icon:t.icon})));
    const seen=new Set(),unique=pool.filter(x=>{if(seen.has(x.q))return false;seen.add(x.q);return true;});
    return shuffle(unique).slice(0,limit).map(x=>{
      const options=shuffle([x.answer,...shuffle(x.distractors).slice(0,3)]);
      return {q:x.q,options,correct:options.indexOf(x.answer),theme:x.theme,icon:x.icon};
    });
  };
})();
