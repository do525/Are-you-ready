/* Bouwt de leesbare weetjes-bank uit de landenbank. */
const fs=require('fs');
const countries=JSON.parse(fs.readFileSync('countries-source.json','utf8'));
const regionNames={Africa:'Afrika',Americas:'Amerika',Asia:'Azië',Europe:'Europa',Oceania:'Oceanië'};
const languageNames=new Intl.DisplayNames(['nl'],{type:'language',fallback:'none'});
const currencyNames=new Intl.DisplayNames(['nl'],{type:'currency',fallback:'none'});
const regionNamesNL=new Intl.DisplayNames(['nl'],{type:'region'});
const articles=new Set(['BS','KM','CZ','DO','GM','MV','MH','NL','PH','SC','SB','AE','GB','US','ZA','CF','CD','CG','VA']);
const names=new Map(countries.map(c=>[c.cca3,regionNamesNL.of(c.cca2)]));
const all=[];
function add(id,category,text,falseText){if(text&&!all.some(x=>x.text===text))all.push({id,category,text,...(falseText?{falseText}:{})});}
for(const c of countries.filter(c=>c.unMember&&c.independent).sort((a,b)=>a.cca2.localeCompare(b.cca2))){
  const name=names.get(c.cca3), place=articles.has(c.cca2)?'de '+name:name;
  const category='Landen · '+name, id=c.cca2;
  if(c.capital?.length)add(id+'-capital',category,'De hoofdstad van '+place+' is '+c.capital.join(' en ')+'.');
  if(c.region&&regionNames[c.region])add(id+'-region',category,place.charAt(0).toUpperCase()+place.slice(1)+' ligt in '+regionNames[c.region]+'.');
  if(c.area>0)add(id+'-area',category,'De oppervlakte van '+place+' is ongeveer '+new Intl.NumberFormat('nl-NL').format(c.area)+' km².');
  const currencies=Object.keys(c.currencies||{}).map(code=>currencyNames.of(code)).filter(Boolean);
  if(currencies.length)add(id+'-currency',category,'In '+place+' '+(currencies.length===1?'wordt':'worden')+' '+currencies.join(' en ')+' als munteenheid gebruikt.');
  const languages=Object.keys(c.languages||{}).map(code=>{try{return languageNames.of(code);}catch(_){return null;}}).filter(Boolean);
  if(languages.length)add(id+'-language',category,'In '+place+' worden onder meer '+languages.map(x=>x.toLowerCase()).join(', ')+' gesproken.');
  if(c.tld?.length)add(id+'-domain',category,'De nationale internetextensie van '+place+' is '+c.tld.join(' of ')+'.');
  if(c.cca3)add(id+'-iso',category,'De drieletterige ISO-landcode van '+place+' is '+c.cca3+'.');
  if(c.borders?.length){const borders=c.borders.map(code=>names.get(code)).filter(Boolean);if(borders.length)add(id+'-border',category,place.charAt(0).toUpperCase()+place.slice(1)+' heeft landsgrenzen met '+borders.join(', ')+'.');}
  if(c.idd?.root&&c.idd?.suffixes?.length===1)add(id+'-phone',category,'Het internationale telefoonvoorvoegsel van '+place+' is '+c.idd.root+c.idd.suffixes[0]+'.');
}
const extras={
  'Dieren':['Een octopus heeft drie harten.','Bij veel vlinders zitten smaakreceptoren op de poten.','Een spin heeft acht poten.','Een dolfijn is een zoogdier en ademt lucht.','Een honingbij heeft zes poten.','Pinguïns gebruiken hun vleugels als zwempoten.'],
  'Ruimtevaart':['Licht van de zon doet er ongeveer acht minuten over om de aarde te bereiken.','De maan draait om de aarde.','Mars is de vierde planeet vanaf de zon.','Saturnus heeft een opvallend stelsel van ringen.','De zwaartekracht aan het maanoppervlak is ongeveer een zesde van die op aarde.'],
  'Menselijk lichaam':['Een volwassen mens heeft meestal 206 botten.','Het hart pompt bloed door het lichaam.','De longen nemen zuurstof op uit de ingeademde lucht.','De huid is het grootste orgaan van het menselijk lichaam.'],
  'Scheikunde':['Het symbool voor goud is Au.','Het symbool voor ijzer is Fe.','Het symbool voor waterstof is H.','Neon is een edelgas.','Zuurstof heeft atoomnummer 8.'],
  'Muziek':['Een standaardgitaar heeft meestal zes snaren.','Een cello wordt vaak zittend tussen de knieën bespeeld.','Een piano heeft hamertjes die snaren aanslaan.','Een trombone heeft meestal een uitschuifbare schuif.'],
  'Sport':['Een voetbalteam speelt normaal met elf spelers.','Bij basketbal staan normaal vijf spelers per team op het veld.','Bij volleybal staan zes spelers per team op het veld.','Bij korfbal bestaat een team uit acht spelers.'],
  'Wiskunde':['Een driehoek heeft drie zijden.','Een cirkel heeft geen hoeken.','Een kubus heeft zes vierkante vlakken.','Een priemgetal heeft precies twee positieve delers.'],
  'Voeding':['Een banaan is botanisch een bes.','Een aardbei is botanisch een verzamelvrucht.','Cacao wordt gemaakt van cacaobonen.','Yoghurt ontstaat door melk te fermenteren met bacteriën.'],
  'Natuur':['Water bevriest bij normale luchtdruk rond 0 °C.','Planten gebruiken licht bij fotosynthese.','Een vulkaan kan lava aan het aardoppervlak uitstoten.','Een regenboog ontstaat door breking en weerkaatsing van licht in waterdruppels.'],
  'Spellen':['Een schaakbord heeft 64 velden.','Bij boter-kaas-en-eieren bestaat het bord uit negen vakken.','Bij domino hebben stenen twee helften.','Bij vier op een rij wint een speler met vier schijven op een lijn.'],
  'Techniek':['Een QR-code kan informatie in een patroon van vierkantjes opslaan.','Een byte bestaat uit acht bits.','Een touchscreen registreert aanrakingen op een scherm.','Een glasvezelkabel transporteert gegevens met licht.'],
  'Geschiedenis':['De eerste bemande maanlanding vond plaats in 1969.','De Berlijnse Muur ging in november 1989 open.','De boekdrukkunst met losse metalen letters werd in Europa in de vijftiende eeuw door Gutenberg ontwikkeld.']
};
delete extras.Scheikunde;delete extras.Muziek;delete extras.Sport;
extras.Dieren=extras.Dieren.filter(t=>!t.includes('Een spin heeft')&&!t.includes('Een honingbij heeft'));
for(const [category,items] of Object.entries(extras))items.forEach((text,i)=>add('extra-'+category+'-'+i,category,text));
for(const x of require('./weetjes-onderwerpen.cjs').makeTopicFacts())add(x.id,x.category,x.text,x.falseText);
if(all.length<1001||new Set(all.map(x=>x.category)).size<100)throw Error('Onvoldoende weetjes of categorieën');
const header='/* Weetjesbank. Landengegevens: https://github.com/mledoze/countries, ODbL 1.0, zie countries-LICENSE.txt en countries-source.json. Gebouwd met build-weetjes.cjs. */\n';
fs.writeFileSync('weetjes-bank.js',header+'window.WEETJES_BANK = '+JSON.stringify(all,null,2)+';\n','utf8');
console.log(all.length+' weetjes, '+new Set(all.map(x=>x.category)).size+' categorieën');
