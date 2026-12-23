from resources import *
import subprocess as sp, secrets, base64
def run(*args):
    sp.run(list(map(str,args)),cwd=SRC,check=True)
def build():
    sdk=Path(os.environ.get('MU_BUILD_SDK',QA/'sdk'))
    tools=sdk/'android-16'
    if not tools.exists():tools=sdk/'build-tools/36.0.0'
    jar=sdk/'android-35/android.jar'
    if not jar.exists():jar=sdk/'platforms/android-35/android.jar'
    if not jar.is_file() or not (tools/'aapt2.exe').is_file():raise RuntimeError('Set MU_BUILD_SDK to Android SDK with platform 35 and build-tools 36.0.0')
    work=QA/'android'
    work.mkdir(exist_ok=True)
    classes=work/'classes'
    classes.mkdir(exist_ok=True)
    key=QA/'signing' if PORTABLE else ROOT/'analysis/android_web_v06/signing'
    key.mkdir(exist_ok=True)
    pwd=key/'password.txt'
    if not pwd.exists():pwd.write_text(secrets.token_urlsafe(32),encoding='ascii')
    os.environ['MU_TEST_SIGN']=pwd.read_text(encoding='ascii')
    ks=key/'muss2-test.p12'
    if not ks.exists():
        run('keytool','-genkeypair','-keystore',ks,'-alias','muss2test','-storepass:env','MU_TEST_SIGN','-keypass:env','MU_TEST_SIGN','-keyalg','RSA','-keysize','3072','-validity','3650','-dname','CN=MUSS2.TOP Android Test, O=MUSS2.TOP')
    run(tools/'aapt2.exe','compile','--dir',SRC/'res','-o',work/'compiled.zip')
    run(tools/'aapt2.exe','link','-o',work/'shell.apk','--manifest',SRC/'AndroidManifest.xml','-I',jar,work/'compiled.zip')
    run('javac','-encoding','UTF-8','-g:none','-source','8','-target','8','-Xlint:-options','-bootclasspath',str(jar)+';'+str(tools/'core-lambda-stubs.jar'),'-d',classes,*sorted((SRC/'src').glob('*.java')))
    run('java','-cp',tools/'lib/d8.jar','com.android.tools.r8.D8','--min-api','26','--lib',jar,'--output',work,*sorted(classes.rglob('*.class')))
    if not PORTABLE:assert (QA/'build.exit').read_text(encoding='utf-8').strip()=='0'
    dist=DIST
    assert 'DIAGCOUNT' not in (SRC/'bridge.js').read_text(encoding='utf-8') and 'MUdiag' not in (SRC/'src/GameActivity.java').read_text(encoding='utf-8')
    print('Browser build',dist,flush=True)
    assert (dist/'index.html').exists()
    os.environ.update(MU_ENGINE=str(WEB),MU_KIT=str(OLD),MU_QA=str(QA))
    run('bun' if PORTABLE else ROOT/'analysis/web_tools/bun-windows-x64/bun.exe',SRC/'bundle.ts')
    names=json.loads((QA/'index.json').read_text(encoding='utf-8'))
    unsigned=work/'combined.apk'
    shutil.copyfile(QA/'resources.zip',unsigned)
    with ZipFile(unsigned,'a',compression=ZIP_DEFLATED,compresslevel=5,allowZip64=False) as out:
        with ZipFile(work/'shell.apk') as shell:
            for item in shell.infolist():
                out.writestr(item,shell.read(item),compress_type=ZIP_STORED if item.filename=='resources.arsc' else item.compress_type)
        out.write(work/'classes.dex','classes.dex',compress_type=ZIP_STORED)
        def add(url,data):
            assert url not in names,url
            asset='v/'+str(len(names))
            names[url]=asset
            out.writestr('assets/'+asset,data)
        for f in (dist/'assets').rglob('*'):
            if f.is_file():add(f.relative_to(dist).as_posix(),f.read_bytes())
        add('build.json',(dist/'build.json').read_bytes())
        add('choi.html',(SRC/'choi.html').read_bytes())
        add('app.js',(QA/'android-bridge.js').read_bytes())
        page=(dist/'index.html').read_text(encoding='utf-8').replace('<head>','<head><script src="/app.js"></script>')
        add('index.html',page.encode())
        add('muss2-serverlist.txt','[1:MUSS2:MUSS2.TOP:V56:vi](160.30.161.189:44405@wss://muss2.invalid)\n- 0: MUSS2.TOP\n  - 20: Sub PK\n')
        add('LICENSE.txt',(WEB/'LICENSE').read_bytes())
        for f in (OLD/'LICENSES/npm').rglob('*'):
            if f.is_file():out.write(f,'assets/notices/'+f.relative_to(OLD/'LICENSES/npm').as_posix())
        out.writestr('assets/index.json',json.dumps(names,ensure_ascii=False,separators=(',',':')).encode())
    run(tools/'zipalign.exe','-f','4',unsigned,work/'aligned.apk')
    path=work/'MUSS2TOP_V56_TEST.apk'
    signer=['java','-jar',tools/'lib/apksigner.jar']
    run(*signer,'sign','--ks',ks,'--ks-key-alias','muss2test','--ks-pass','env:MU_TEST_SIGN','--v4-signing-enabled','false','--out',path,work/'aligned.apk')
    run(*signer,'verify','--verbose','--print-certs',path)
    run(tools/'zipalign.exe','-c','4',path)
    print('APK',path,path.stat().st_size,flush=True)
if __name__=='__main__':build()
