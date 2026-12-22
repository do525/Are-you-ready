// node build-icons.cjs met sharp
const fs = require('node:fs');
const sharp = require('sharp');
const logo = fs.readFileSync('assets/ready.svg');
const icon = width => sharp(logo, {density:480}).resize(width).png().toBuffer();
async function build() {
  const sizes=[16,32,48,64];
  const parts=await Promise.all(sizes.map(icon));
  const head=Buffer.alloc(6+sizes.length*16);
  head.writeUInt16LE(1,2);
  head.writeUInt16LE(sizes.length,4);
  let start=head.length;
  parts.forEach((part,i)=>{
    const at=6+16*i;
    head[at]=head[at+1]=sizes[i];
    head.writeUInt16LE(1,at+4);
    head.writeUInt16LE(32,at+6);
    head.writeUInt32LE(part.length,at+8);
    head.writeUInt32LE(start,at+12);
    start+=part.length;
  });
  fs.writeFileSync('favicon.ico',Buffer.concat([head,...parts]));
  fs.writeFileSync('assets/favicon-96.png',await icon(96));
  for (const [name,size,ratio] of [['ready-512',512,.86],['ready-192',192,.86],['apple-touch-icon',180,.82],['ready-maskable',512,.66]]) {
    await sharp({create:{width:size,height:size,channels:4,background:'#191537'}})
      .composite([{input:await icon(Math.round(size*ratio))}]).png().toFile('assets/'+name+'.png');
  }
}
build().catch(e=>{ console.error(e); process.exitCode=1; });
