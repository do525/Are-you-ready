// Bouw een versie zonder submappen en de wijzigingen voor de al geüploade versie 9.
const fs=require('node:fs');
const path=require('node:path');
const JSZip=require('jszip');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'GitHub-herstel');
const archive=path.join(root,'GitHub-zonder-mappen.zip');
const hash=data=>createHash('sha256').update(data).digest('hex').slice(0,14);

// Drie verschillende licenties hadden dezelfde bestandsnaam.
function flat(s){
  return s.replace(/assets\/(dompurify|fredoka|nunito)\/LICENSE\b(?!-)/g,'LICENSE-$1.txt')
          .replace(/assets\/(?:spotlight\/|dompurify\/|fredoka\/|nunito\/)?|layouts\//g,'');
}

async function build(){
  const source=await JSZip.loadAsync(fs.readFileSync(path.join(root,'GitHub-upload.zip')),{checkCRC32:true});
  const files=new Map(), changed=new Set();
  for(const entry of Object.values(source.files)){
    if(entry.dir)continue;
    const name=flat(entry.name);
    if(!/^[a-z0-9._-]+$/i.test(name)||name==='.'||name==='..'||files.has(name))throw Error('Controleer '+entry.name);
    const original=await entry.async('nodebuffer');
    let data=original;
    if(/\.(html|webmanifest|js|css)$/.test(name)&&name!=='sw.js')data=Buffer.from(flat(original.toString()));
    if(!data.equals(original)||name!==path.posix.basename(entry.name))changed.add(name);
    files.set(name,data);
  }
  // Geef de browser een nieuw adres voor gewijzigde scripts, stijlbladen en het manifest.
  const refs=new Set(['index.html']);
  const html=files.get('index.html').toString().replace(/\b(src|href)="([^"]+)"/g,(match,attr,url)=>{
    if(url.includes(':')||url.startsWith('#'))return match;
    const name=url.split('?')[0];
    if(!files.has(name))throw Error('Bestand ontbreekt '+name);
    const ref=changed.has(name)&&/\.(webmanifest|css|js)$/.test(name)?name+'?v='+hash(files.get(name)):url;
    refs.add(ref);
    return attr+'="'+ref+'"';
  });
  files.set('index.html',Buffer.from(html));
  const cached=new Set([...refs].map(ref=>ref.split('?')[0]));
  for(const name of files.keys()){
    if(!cached.has(name)&&/\.(png|svg|webp|woff2)$/.test(name)&&name!=='share.png')refs.add(name);
  }
  const assets=[...refs].filter(name=>!name.includes('LICENSE')&&name!=='share.png');
  const worker=fs.readFileSync(path.join(__dirname,'offline-worker.js'),'utf8');
  const digest=createHash('sha256').update(worker);
  for(const ref of assets)digest.update(ref).update(files.get(ref.split('?')[0]));
  const version=digest.digest('hex').slice(0,14);
  files.set('sw.js',Buffer.from('const version="'+version+'";\nconst assets='+JSON.stringify(assets,null,2)+';\n'+worker));
  changed.add('sw.js');

  const zip=new JSZip();
  for(const [name,data] of files)zip.file(name,data);
  const bytes=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:9}});
  await JSZip.loadAsync(bytes,{checkCRC32:true});
  fs.mkdirSync(output,{recursive:true});
  if(fs.lstatSync(output).isSymbolicLink())throw Error('De herstelmap is een koppeling.');
  const previous=fs.existsSync(archive)?await JSZip.loadAsync(fs.readFileSync(archive)):null;
  for(const name of fs.readdirSync(output)){
    const target=path.join(output,name);
    if(!changed.has(name)||!fs.lstatSync(target).isFile())throw Error('Onverwacht bestand in de herstelmap '+name);
    const before=fs.readFileSync(target), old=previous?.file(name);
    if(!before.equals(files.get(name))&&!(old&&before.equals(await old.async('nodebuffer'))))throw Error('Lokaal gewijzigd bestand '+name);
  }
  for(const name of changed)fs.writeFileSync(path.join(output,name),files.get(name));
  fs.writeFileSync(archive,bytes);
  console.log('Herstelmap',changed.size,[...changed].join(', '));
  console.log('Volledige zip',files.size,'bestanden. Versie',version);
}
build().catch(e=>{console.error(e);process.exitCode=1;});
