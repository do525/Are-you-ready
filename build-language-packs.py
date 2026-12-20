"""Maak lokale taalbestanden met de Argos CTranslate2-modellen in de tijdelijke bouwmap."""
import json, os, re, time
from pathlib import Path
import ctranslate2
import sentencepiece as spm

root=Path(os.environ['TEMP'])/'party-game-language-build'
corpus=json.loads((root/'corpus.json').read_text(encoding='utf8'))
out=Path('languages');out.mkdir(exist_ok=True)
old=root/'translations.jsonl'
checkpoint=root/'translations-v2.jsonl'
partfile=root/'translation-parts-v3.jsonl'

def read_rows(file):
    rows={}
    if file.exists():
        for line in file.read_text(encoding='utf8').splitlines():
            try:
                row=json.loads(line);rows[row[0]]=row[1:]
            except (ValueError,IndexError):
                pass
    return rows

cached_en={k:' '.join(v[0].replace('▁',' ').split()) for k,v in read_rows(old).items()}
done=read_rows(checkpoint)
parts=read_rows(partfile)
for key,value in done.items():
    if len(value)==3:parts.setdefault(key,value)

def split_source(s):
    if s.startswith(('Situatie:','Wat kies je:')):
        return re.split(r'(?<=[?.!])\s+(?=[A-ZÀ-ÖØ-Þ])',s)
    return [s]

def model(folder):
    pkg=next((root/folder).iterdir())
    sp=spm.SentencePieceProcessor(model_file=str(pkg/'sentencepiece.model'))
    tr=ctranslate2.Translator(str(pkg/'model'),device='cpu',compute_type='int8',
                              inter_threads=1,intra_threads=min(8,os.cpu_count() or 4))
    return sp,tr

def translate(texts, pair):
    if not texts:return []
    sp,tr=pair
    tokens=[sp.encode(t,out_type=str) for t in texts]
    result=tr.translate_batch(tokens,beam_size=1,batch_type='tokens',max_batch_size=2048,
                              max_decoding_length=220,replace_unknowns=True)
    return [' '.join(''.join(r.hypotheses[0]).replace('▁',' ').split()) for r in result]

todo=[s for s in corpus if s not in done]
needed=sorted({p for s in todo for p in split_source(s) if p not in parts},key=len)
print(f'{len(todo)} teksten, {len(needed)} unieke zinnen te vertalen',flush=True)
if needed:
    nl_en=model('nl_en');en_de=model('en_de');en_fr=model('en_fr')
    start=time.monotonic()
    with partfile.open('a',encoding='utf8') as f:
        for i in range(0,len(needed),128):
            batch=needed[i:i+128]
            missing=[s for s in batch if not cached_en.get(s)]
            fresh=dict(zip(missing,translate(missing,nl_en)))
            en=[cached_en.get(s) or fresh.get(s) or s for s in batch]
            de=translate(en,en_de);fr=translate(en,en_fr)
            for s,e,d,r in zip(batch,en,de,fr):
                parts[s]=[e or s,d or e or s,r or e or s]
                f.write(json.dumps([s,*parts[s]],ensure_ascii=False)+'\n')
            f.flush()
            if i%1024==0:print(f'{i+len(batch)}/{len(needed)} in {time.monotonic()-start:.0f}s',flush=True)

for s in todo:
    chunks=split_source(s)
    done[s]=[' '.join(parts[p][i] for p in chunks) for i in range(3)]
with checkpoint.open('w',encoding='utf8') as f:
    for s in corpus:
        if s in done:f.write(json.dumps([s,*done[s]],ensure_ascii=False)+'\n')
for idx,lang in enumerate(('en','de','fr')):
    pack={s:done[s][idx] for s in corpus if s in done}
    payload=json.dumps(pack,ensure_ascii=False,separators=(',',':'))
    (out/(lang+'.js')).write_text('(window.GameLanguagePacks=window.GameLanguagePacks||{})['+json.dumps(lang)+']='+payload+';\n',encoding='utf8')
    print(lang,len(pack),flush=True)
