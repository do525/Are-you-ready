"""Download de optionele bouwmodellen naar een tijdelijke map."""
import os, urllib.request, zipfile
from pathlib import Path
root=Path(os.environ['TEMP'])/'party-game-language-build'
root.mkdir(exist_ok=True)
for pair,version in {'nl_en':'1_8','en_de':'1_9','en_fr':'1_9'}.items():
    archive=root/(pair+'.argosmodel')
    target=root/pair
    if not archive.exists():
        url=f'https://data.argosopentech.com/argospm/v1/translate-{pair}-{version}.argosmodel'
        partial=archive.with_suffix('.download')
        urllib.request.urlretrieve(url,partial)
        partial.replace(archive)
    if not target.exists():
        target.mkdir()
        with zipfile.ZipFile(archive) as z:
            for entry in z.infolist():
                dest=(target/entry.filename).resolve()
                if not dest.is_relative_to(target.resolve()):raise ValueError('Ongeldig archiefpad')
            z.extractall(target)
    print(pair,'gereed')
