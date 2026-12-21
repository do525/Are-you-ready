// Run with Node 24: node --expose-internals build-language-corpus.cjs <output.json>
const fs=require('node:fs'),vm=require('node:vm');
const acorn=require('internal/deps/acorn/acorn/dist/acorn');
const output=process.argv[2];if(!output)throw Error('Geef het uitvoerbestand op.');
const ctx={console};ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
const dataFiles=['data-basis.js','vmr-grappig.js','vmr-normaal.js','vmr-spicy.js','vmr-extreem.js','vmr-nooit.js','vmr-overig.js','vmr-aanvulling.js','vmr-themas.js','truth-or-dare.js','woordspellen.js','wie-charades-booimit.js','triviant-weetjes.js','weetjes-bank.js','quiz-themas.js'];
for(const f of dataFiles)vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
const data=vm.runInContext('({DATA_POOLS,VMR_POOL,WEETJES_300,quiz:window.QUIZ_THEMES,bank:window.WEETJES_BANK,games:GAMES,categories:VMR_CATEGORIES})',ctx);
const strings=new Set();
function add(s){
  if(typeof s!=='string')return;
  s=s.trim().replace(/\s+/g,' ');
  if(s.length<2||s.length>500||!/[A-Za-zÀ-ÿ]/.test(s)||/[<>{}\\]/.test(s)||/^(?:https?:|#[\da-f]+$)/i.test(s)||/=>|\b(?:onclick|querySelector|function\s|document\.|window\.)/.test(s))return;
  strings.add(s);
}
function visit(o){
  if(typeof o==='string')add(o);
  else if(Array.isArray(o))o.forEach(visit);
  else if(o&&typeof o==='object')for(const [k,v]of Object.entries(o))if(!['id','uid','color','hex','icon','svg','html','art'].includes(k))visit(v);
}
visit(data.DATA_POOLS);visit(data.VMR_POOL);visit(data.WEETJES_300);visit(data.quiz);visit(data.bank);
visit(data.games.map(({title,badge,sub,rules})=>({title,badge,sub,rules})));
visit(data.categories);
function literal(s){
  add(s);
  for(const part of s.split(/<[^>]*>/))add(part);
  for(const m of s.matchAll(/\b(?:title|placeholder|aria-label)\s*=\s*["']([^"'<>]+)["']/gi))add(m[1]);
}
function walk(o){
  if(!o||typeof o!=='object')return;
  if(o.type==='Literal'&&typeof o.value==='string')literal(o.value);
  if(o.type==='TemplateElement')literal(o.value.cooked||'');
  for(const [k,v]of Object.entries(o)){
    if(['start','end','loc'].includes(k))continue;
    if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')walk(v);
  }
}
for(const f of fs.readdirSync('.').filter(f=>f.endsWith('.js')&&!f.includes('.min.')&&!dataFiles.includes(f)&&f!=='language.js')){
  walk(acorn.parse(fs.readFileSync(f,'utf8'),{ecmaVersion:'latest',sourceType:'script'}));
}
literal(fs.readFileSync('index.html','utf8'));
fs.writeFileSync(output,JSON.stringify([...strings].sort((a,b)=>a.length-b.length||a.localeCompare(b,'nl'))),'utf8');
console.log(strings.size+' teksten verzameld.');
