from pathlib import Path
import re,hashlib,json,os,subprocess
BASE=Path(__file__).resolve().parents[2];HERE=Path(__file__).resolve().parent
CLIENT=Path(r'D:\NguyenDangDung\JOB MU\Source-Cliente\source')
source=(CLIENT/'CustomCloak.cpp').read_text(encoding='utf-8-sig')
begin=source.index('void cCustomCloak::RenderCEffect(');fn=source[begin:]
markers=list(re.finditer(r'\bcase\s+(\d+)\s*:',fn));selected={34,39,49,71,72,74}
chunks=[];lines={}
for i,m in enumerate(markers):
 if int(m[1]) not in selected:continue
 end=markers[i+1].start() if i+1<len(markers) else fn.index('default:',m.end())
 chunks.append(fn[m.start():end]);lines[m[1]]=source[:begin+m.start()].count('\n')+1
default=fn[fn.index('default:'):]
head=fn[:fn.index('case')]
helpers=source[source.index('float Render('):begin].replace('timeGetTime()', 'fixtureTime')
work=HERE/'native_fixture';work.mkdir(exist_ok=True)
prefix=r'''
#include <cmath>
#include <cstdio>
#include <vector>
#include "_TextureIndex.h"
using vec3_t=float[3];
float WorldTime;unsigned fixtureTime;
void Vector(float x,float y,float z,float*o){o[0]=x;o[1]=y;o[2]=z;}
void glColor3fv(float*){}
struct OBJECT{float Alpha=.8f;int BlendMesh=-1;float BlendMeshLight=.7f,BlendMeshTexCoordU=.12f,BlendMeshTexCoordV=-.25f;int HiddenMesh=-1;};
struct BMD{float BodyLight[3];void RenderMesh(int mesh,int flag,float alpha,int blend,float gain,float u,float v,int texture){printf("[\"mesh\",%d,%d,%.9g,%d,%.9g,%.9g,%.9g,%d,%.9g,%.9g,%.9g],",mesh,flag,alpha,blend,gain,u,v,texture,BodyLight[0],BodyLight[1],BodyLight[2]);}};
void RenderBrightEffect(BMD*,int tex,int bone,float scale,float*rgb,OBJECT*){printf("[\"sprite\",%d,%d,%.9g,%.9g,%.9g,%.9g],",tex,bone,scale,rgb[0],rgb[1],rgb[2]);}
struct CEFFECT_DATA{int EffectIndex;};
class cCustomCloak{public:CEFFECT_DATA info;CEFFECT_DATA*GetInfoCEffectByItem(int){return &info;}void RenderCEffect(int,OBJECT*,BMD*);};
cCustomCloak gCloak;
'''
main=r'''
int main(){
 printf("{\"constants\":{\"light\":%d,\"flareBlue\":%d,\"shiny\":%d},\"frames\":[",BITMAP_LIGHT,BITMAP_FLARE_BLUE,BITMAP_SHINY);
 int ids[]={34,39,49,59,71,72,74};int times[]={0,1,49,50,599,600,749,750,999,1000,1001,1570,2001,6283};
 for(int e:ids)for(int t:times)for(int b=0;b<2;b++){
  fixtureTime=t;WorldTime=(float)t;BMD model;OBJECT object;
  Vector(b?.3f:1.f,b?.6f:1.f,b?.9f:1.f,model.BodyLight);gCloak.info.EffectIndex=e;
  printf("{\"effect\":%d,\"time\":%d,\"body\":[%.9g,%.9g,%.9g],\"calls\":[",e,t,model.BodyLight[0],model.BodyLight[1],model.BodyLight[2]);
  gCloak.RenderCEffect(0,&object,&model);printf("null]},");
 }printf("null]}");}
'''
(work/'fixture.cpp').write_text(prefix+helpers+head+'\n'.join(chunks)+default+main,encoding='utf-8')
TOOL=Path(r'D:\MU OK\CONG_CU_BUILD_HANZO_20261101');VC=TOOL/'portable/VC/Tools/MSVC/14.29.30133';SDK=TOOL/'sdk/c';INC=SDK/'Include/10.0.26100.0'
env=dict(os.environ,INCLUDE=';'.join(map(str,[VC/'include',INC/'ucrt',INC/'shared',INC/'um',CLIENT])),LIB=';'.join(map(str,[VC/'lib/x86',VC/'lib/onecore/x86',SDK/'ucrt/x86',SDK/'um/x86'])))
p=subprocess.run([str(VC/'bin/Hostx64/x86/cl.exe'),'/nologo','/EHsc','/std:c++17','/utf-8','/MT','fixture.cpp','/Fe:fixture.exe'],cwd=work,env=env,capture_output=True)
(work/'build.log').write_bytes(p.stdout+p.stderr);assert p.returncode==0,(p.stdout+p.stderr).decode(errors='replace')
p=subprocess.run([str(work/'fixture.exe')],capture_output=True,text=True,check=True)
d=json.loads(p.stdout);d['frames']=[f for f in d['frames'] if f]
for f in d['frames']:f['calls']=[c for c in f['calls'] if c]
d['provenance']=dict(source=str(CLIENT/'CustomCloak.cpp'),sha256=hashlib.sha256((CLIENT/'CustomCloak.cpp').read_bytes()).hexdigest(),case_lines=lines,case59='native default branch; no dedicated case59',source_logic_changed=False)
(HERE/'native_trace.json').write_text(json.dumps(d,indent=1),encoding='utf-8')
target=BASE/'MU.Web/versions/muss2/content/ceffect_trace.json';target.write_text(json.dumps(d,separators=(',',':')),encoding='utf-8')
print(json.dumps(dict(frames=len(d['frames']),mesh_calls=sum(c[0]=='mesh'for f in d['frames']for c in f['calls']),sprite_calls=sum(c[0]=='sprite'for f in d['frames']for c in f['calls']),constants=d['constants'],source_sha256=d['provenance']['sha256'])))
