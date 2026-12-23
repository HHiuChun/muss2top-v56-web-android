from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
import json,hashlib,os,sys,shutil
ROOT=Path(__file__).resolve().parents[1]
PORTABLE=(ROOT/'frontend/package.json').is_file() and (ROOT.parent/'dist/choi.html').is_file()
QA=(ROOT.parent.parent/(ROOT.parent.name+'-android-work')) if PORTABLE else ROOT/'analysis/web_android_v10'
OLD=ROOT.parent if PORTABLE else ROOT/'output/MUSS2TOP_WEB_V56_0_10_CHO_DEV'
WEB=ROOT/('frontend' if PORTABLE else 'MU.Web')
SRC=ROOT/'MU.Mobile'
DIST=OLD/'dist'
def digest(b):return hashlib.sha256(b).hexdigest()
def common():
    # Use verified portable assets. HTML, mobile CSS and engine chunks are taken from the new build.
    QA.mkdir(exist_ok=True,parents=True)
    files={}
    for base,pre in [(OLD/'dist',''),(OLD/'client-reference/Data','Data/')]:
        for p in base.rglob('*'):
            if not p.is_file():continue
            rel=pre+p.relative_to(base).as_posix()
            if rel.split('/')[0] in ('assets','dev','game-assets-v097d') or rel in ('index.html','sw.js','muss2-serverlist.txt','build.json','choi.html','assets-index-v097d.json'):continue
            if p.suffix.lower() in ('.exe','.dll','.bat','.ps1','.ini','.cmd','.pdb','.apk','.config','.ts'): raise ValueError(rel)
            url=rel.lower() if pre else rel
            assert url not in files,url
            files[url]=p
    names={};total=0
    with ZipFile(QA/'resources.zip','w',compression=ZIP_DEFLATED,compresslevel=4,allowZip64=False) as z:
        for i,(url,p) in enumerate(sorted(files.items())):
            name='b/'+str(i)
            z.write(p,'assets/'+name)
            names[url]=name
            total+=p.stat().st_size
    (QA/'index.json').write_text(json.dumps(names,ensure_ascii=False),encoding='utf-8')
    print(len(names),total,(QA/'resources.zip').stat().st_size,flush=True)
if __name__=='__main__': common()
