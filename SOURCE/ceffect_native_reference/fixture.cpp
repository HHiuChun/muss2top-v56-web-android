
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
float Render(float a1, float a2) //Main S13; Not here
{
	float v5;
	float v2 = a2 * 0.01745f;
	float v6 = (float)((int)(v2 * 1000.0f / a1 + fixtureTime) % (int)(6283.185546875f / a1)) * 0.001f * a1;

	if (v6 >= 3.14f)
		v5 = cosf(v6);
	else
		v5 = -cosf(v6);
	return (float)((v5 + 1.0f) * 0.5f);
}
double sub_4E7B95(float a1)
{
	return (float)sin(a1);
}
double sub_639050(float a1)
{
	double result;

	if (a1 >= 0.0)
		result = a1;
	else
		result = -a1;
	return result;
}
double sub_6581EA(float a1, float a2)
{
	double result; // st7@2

	if (a2 >= (double)a1)
		result = a1;
	else
		result = a2;
	return result;
}
void cCustomCloak::RenderCEffect(int ItemIndex, OBJECT* o, BMD* b) // OK
{
	CEFFECT_DATA* CEffectData = gCloak.GetInfoCEffectByItem(ItemIndex);
	vec3_t WorldPos;
	vec3_t Color;

	if (CEffectData)
	{
		switch (CEffectData->EffectIndex)
		{
		case  34:
		{
			// ----
			glColor3fv(b->BodyLight);
			// ----
			b->RenderMesh(
				0,
				2,
				o->Alpha,
				o->BlendMesh,
				o->BlendMeshLight,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				-1);
			float v827 = Render(-8.0, 0.0);
			if (v827 > 1.0)
				v827 = 1.0;
			b->RenderMesh(
				0,
				2,
				o->Alpha,
				0,
				v827,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				532567);
			b->RenderMesh(
				1,
				2,
				o->Alpha,
				1,
				v827,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				532567);
			v827 = Render(-4.0, 0.0) * 0.7 + 0.300000011920929;
			if (v827 > 1.0)
				v827 = 1.0;
			int v826 = (int)WorldTime % 750 / 50;
			float v829 = (double)(v826 % 4) * 0.25;
			float v831 = (double)(v826 / 4) * 0.25;
			(b->BodyLight[0]) = 0.15000001;
			(b->BodyLight[1]) = 0.30000001;
			(b->BodyLight[2]) = 1.0;
			b->RenderMesh(
				2,
				66,
				o->Alpha,
				2,
				v827,
				v829,
				v831,
				532566);
		}
		break;
		
case  39:
		{
			// ----
			glColor3fv(b->BodyLight);
			// ----
			b->RenderMesh(
				1,
				2,
				o->Alpha,
				o->BlendMesh,
				o->BlendMeshLight,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				o->HiddenMesh);
			(b->BodyLight[0]) = 0.5;
			(b->BodyLight[1]) = 0.5;
			(b->BodyLight[2]) = 0.5;
			float v401 = ((int)WorldTime % 2000) * 0.0005000000237487257;
			b->RenderMesh(0, 66, o->Alpha, 0, o->BlendMeshLight, o->BlendMeshTexCoordU, v401, 532771);
			(b->BodyLight[0]) = 1.0;
			(b->BodyLight[1]) = 0.69999999;
			(b->BodyLight[2]) = 1.0;
			int v806 = 1000;
			float v551 = (double)(v806 - (int)WorldTime % 1001) / (double)v806;
			b->RenderMesh(2, 66, o->Alpha, 2, o->BlendMeshLight, v551, o->BlendMeshTexCoordV, -1);
			b->RenderMesh(2, 66, o->Alpha, 2, o->BlendMeshLight, v551, o->BlendMeshTexCoordV, -1);
		}
		break;
		
case  49:
		{
			// ----
			glColor3fv(b->BodyLight);
			// ----
			b->RenderMesh(
				0,
				2,
				o->Alpha,
				o->BlendMesh,
				o->BlendMeshLight,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				-1);
			b->RenderMesh(
				1,
				2,
				o->Alpha,
				o->BlendMesh,
				o->BlendMeshLight,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				-1);
			b->RenderMesh(
				1,
				2,
				o->Alpha,
				o->BlendMesh,
				o->BlendMeshLight,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				-1);
			float v976 = Render(-4.0, 0.0) * 0.7 + 0.300000011920929;
			if (v976 > 1.0)
				v976 = 1.0;
			b->RenderMesh(
				1,
				2,
				o->Alpha,
				1,
				v976,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				532568);
			float v770 = o->BlendMeshTexCoordV,
				v771 = ((int)WorldTime % 2000)
				* 0.0005000000237487257;
			b->RenderMesh(
				1,
				2,
				o->Alpha,
				1,
				v976,
				v771,
				v770,
				532568);
			int v979 = 50;
			int v772 = (int)WorldTime;
			int v975 = v772 % (15 * v979) / v979;
			float v978 = (double)(v975 % 4) * 0.25;
			float v980 = (double)(v975 / 4) * 0.25;
			(b->BodyLight[0]) = 0.15000001;
			(b->BodyLight[1]) = 0.40000001;
			(b->BodyLight[2]) = 1.0;
			b->RenderMesh(
				2,
				66,
				o->Alpha,
				2,
				v976,
				v978,
				v980,
				-1);
			v976 = Render(-4.0, 0.0);
			if (v976 > 1.0)
				v976 = 1.0;
			b->RenderMesh(
				3,
				66,
				o->Alpha,
				3,
				v976,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				-1);
		}
		break;
		
case  71:
		{
			glColor3fv(b->BodyLight);
			// ----	
			b->RenderMesh(0, 2, o->Alpha, o->BlendMesh, o->BlendMeshLight, o->BlendMeshTexCoordU, o->BlendMeshTexCoordV, -1);
			float v550 = Render(-4.0, 0.0) * 0.4000000059604645 + 0.6000000238418579;
			b->RenderMesh(0, 66, o->Alpha, 0, v550, o->BlendMeshTexCoordU, o->BlendMeshTexCoordV, 532768);
			b->RenderMesh(1, 2, o->Alpha, o->BlendMesh, o->BlendMeshLight, o->BlendMeshTexCoordU, o->BlendMeshTexCoordV, -1);
			b->RenderMesh(3, 70, o->Alpha, o->BlendMesh, o->BlendMeshLight, o->BlendMeshTexCoordU, o->BlendMeshTexCoordV, -1);
			(b->BodyLight[0]) = 0.4;
			(b->BodyLight[1]) = 0.4;
			(b->BodyLight[2]) = 1.0;
			b->RenderMesh(3, 2, o->Alpha, 3, o->BlendMeshLight, o->BlendMeshTexCoordU, o->BlendMeshTexCoordV, -1);
			int BlessedSword012 = 1000;
			float BlessedSword022 = (((int)((BlessedSword012 - WorldTime)) % 1001)) / (double)BlessedSword012;
			(b->BodyLight[0]) = 0.69999999;
			(b->BodyLight[1]) = 0.89999998;
			(b->BodyLight[2]) = 1.0;
			b->RenderMesh(2, 66, o->Alpha, 2, o->BlendMeshLight, BlessedSword022, o->BlendMeshTexCoordV, -1);
		}
		break;
		
case  72:
		{
			glColor3fv(b->BodyLight);

			float v550 = Render(-4.0, 0.0) * 0.4000000059604645 + 0.6000000238418579;
			int BlessedSword01 = 1000;
			float BlessedSword02 = (((int)((BlessedSword01 - WorldTime)) % 1001)) / (double)BlessedSword01;
			// ----	
			b->RenderMesh(0, 66, o->Alpha, 4, o->BlendMeshLight, BlessedSword02, o->BlendMeshTexCoordV, -1);
			b->RenderMesh(1, 2, o->Alpha, -1, o->BlendMeshLight, BlessedSword02, o->BlendMeshTexCoordV, -1);
			b->RenderMesh(2, 2, o->Alpha, -1, o->BlendMeshLight, BlessedSword02, o->BlendMeshTexCoordV, -1);
			b->RenderMesh(3, 66, o->Alpha, 4, o->BlendMeshLight, BlessedSword02, o->BlendMeshTexCoordV, -1);
		}
		break;
		
case  74:
		{
			// ----
			glColor3fv(b->BodyLight);
			// ----

			float v827 = Render(-8.0, 0.0);
			if (v827 > 1.0)
				v827 = 1.0;

			b->RenderMesh(0, 2, o->Alpha, 0, v827, o->BlendMeshTexCoordU, o->BlendMeshTexCoordV, 532567);
			b->RenderMesh(1, 2, o->Alpha, 1, v827, o->BlendMeshTexCoordU, o->BlendMeshTexCoordV, 532567);
			v827 = Render(-4.0, 0.0) * 0.7 + 0.300000011920929;
			if (v827 > 1.0)
				v827 = 1.0;
			int v826 = (int)WorldTime % 750 / 50;
			float v829 = (double)(v826 % 4) * 0.25;
			float v831 = (double)(v826 / 4) * 0.25;

			int BlessedSword012 = 1000;
			float BlessedSword022 = (((int)((BlessedSword012 - WorldTime)) % 1001)) / (double)BlessedSword012;
			(b->BodyLight[0]) = 0.69999999;
			(b->BodyLight[1]) = 0.89999998;
			(b->BodyLight[2]) = 1.0;
			b->RenderMesh(2, 66, o->Alpha, 2, o->BlendMeshLight, BlessedSword022, o->BlendMeshTexCoordV, -1);
			//b->RenderMesh(taolao_1, taolao_2, o->Alpha, o->BlendMesh, o->BlendMeshLight, o->BlendMeshTexCoordU, o->BlendMeshTexCoordV, -1);
			b->RenderMesh(0, 2, o->Alpha, o->BlendMesh, o->BlendMeshLight, o->BlendMeshTexCoordU, o->BlendMeshTexCoordV, -1);
			b->RenderMesh(0, 66, o->Alpha, o->BlendMesh, o->BlendMeshLight, o->BlendMeshTexCoordU, o->BlendMeshTexCoordV, -1);
		}
		break;
		default:
		{
			float v1158;
			float v1159;
			float v1700 = Render(-4.0, 0.0) + 0.5;
			Vector(v1700* 1.0, v1700* 0.8999999761581421, v1700* 0.3499999940395355, Color);
			int JointID1[] = { 75,79,80,82,87,88,89 };
			for (int l = 0; l < 7; ++l)
			{
				RenderBrightEffect(b, BITMAP_LIGHT, JointID1[l], 0.60000002, Color, o); //RenderBrightEffect
			}
			for (int m = 3; m < 18; ++m)
			{
				RenderBrightEffect(b, BITMAP_LIGHT, m, 0.44999999, Color, o);
			}
			for (int n = 18; n < 46; ++n)
			{
				if (n != 23 && n != 24 && n != 37 && n != 38)
				{
					RenderBrightEffect(b, BITMAP_LIGHT, n, 0.44999999, Color, o);
				}
			}
			Vector(v1700* 0.949999988079071, v1700* 0.1000000014901161, v1700* 1.0, Color);
			int JointID2[] = { 77,78,90,91 };
			for (int ii = 0; ii < 4; ++ii)
			{
				RenderBrightEffect(b, BITMAP_LIGHT, JointID2[ii], 0.40000001, Color, o);
			}
			int JointID3[] = { 73,74,81,84 };
			for (int jj = 0; jj < 4; ++jj)
			{
				RenderBrightEffect(b, BITMAP_LIGHT, JointID3[jj], 0.40000001, Color, o);
			}
			RenderBrightEffect(b, BITMAP_LIGHT, 1, 1.2, Color, o);
			int JointID4[] = { 2,48,49,50 };
			for (int kk = 0; kk < 4; ++kk)
			{
				RenderBrightEffect(b, BITMAP_LIGHT, JointID4[kk], 0.40000001, Color, o);
			}
			int JointID5[] = { 76,83,85,86 };
			for (int ll = 0; ll < 4; ++ll)
			{
				Vector(v1700 * 0.2000000029802322, v1700 * 0.2000000029802322, v1700 * 1.0, Color);
				RenderBrightEffect(b, BITMAP_LIGHT, JointID5[ll], 0.2, Color, o);
				Vector(v1700 * 1.0, v1700 * 1.0, v1700 * 1.0, Color);
				RenderBrightEffect(b, BITMAP_FLARE_BLUE, JointID5[ll], 0.2, Color, o);
			}
			Vector(v1700* 0.2000000029802322, v1700* 0.2000000029802322, v1700* 1.0, Color);
			int JointID6[] = { 90,78 };
			for (int mm = 0; mm < 2; ++mm)
			{
				RenderBrightEffect(b, BITMAP_LIGHT, JointID6[mm], 0.80000001, Color, o);
			}
			Vector(v1700* 0.2000000029802322, v1700* 0.699999988079071, v1700* 1.0, Color);
			for (int nn = 54; nn < 70; ++nn)
			{
				RenderBrightEffect(b, BITMAP_LIGHT, nn, 0.40000001, Color, o);
			}
			float v311 = ((int)WorldTime % 15) / 37.5;
			v1700 = v311 + 0.5;
			Vector(v1700* 0.0, v1700* 0.1000000014901161, v1700* 1.0, Color);
			RenderBrightEffect(b, BITMAP_LIGHT, 51, 4.0, Color, o);
			RenderBrightEffect(b, BITMAP_LIGHT, 51, 3.5999999, Color, o);
			Vector(1.0, 1.0, 1.0, Color);
			float v1711 = ((int)(WorldTime * 0.09000000357627869) % 90) * 0.01745329238474369;
			float v312 = v1711 + 1.570796370506287;
			float v313 = sub_4E7B95(v312);
			float v1698 = sub_639050(v313);
			float v314 = sub_4E7B95(v1711);
			float v1712 = sub_639050(v314) * 0.800000011920929;
			float v1701 = v1698 * 0.75;
			float v1702 = v1698 * 0.4000000059604645;
			float v1703 = v1698 * 1.0;
			Vector((1.399999976158142 - v1712)** (float*)& v1701, (1.399999976158142 - v1712)* v1702, (1.399999976158142 - v1712)* v1703, Color);
			if (v1712 - 0.2000000029802322 <= 0.0)
				v1159 = 0.0;
			else
				v1159 = v1712 - 0.2000000029802322;
			float v315 = v1159;
			RenderBrightEffect(b, 32614, 51, v315, Color, o);
			v1711 = ((int)(WorldTime * 0.09000000357627869 + 30.0) % 90)
				* 0.01745329238474369;
			float v316 = sub_4E7B95(v1711);
			v1712 = sub_639050(v316) * 0.800000011920929;
			v1701 = v1698 * 0.75;
			v1702 = v1698 * 0.4000000059604645;
			v1703 = v1698 * 1.0;
			Vector((1.399999976158142 - v1712) * *(float*)& v1701, (1.399999976158142 - v1712) * v1702, (1.399999976158142 - v1712) * v1703, Color);
			if (v1712 - 0.2000000029802322 <= 0.0)
				v1158 = 0.0;
			else
				v1158 = v1712 - 0.2000000029802322;
			float v317 = v1158;
			RenderBrightEffect(b, 32614, 51, v317, Color, o);
			// ----
			// ----
			// ----
			glColor3fv(b->BodyLight);
			// ----
			b->RenderMesh(
				0,
				2,
				o->Alpha,
				o->BlendMesh,
				o->BlendMeshLight,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				o->HiddenMesh);
			b->RenderMesh(
				1,
				2,
				o->Alpha,
				o->BlendMesh,
				o->BlendMeshLight,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				o->HiddenMesh);
			b->RenderMesh(
				2,
				2,
				o->Alpha,
				o->BlendMesh,
				o->BlendMeshLight,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				o->HiddenMesh);
			b->RenderMesh(
				3,
				2,
				o->Alpha,
				o->BlendMesh,
				o->BlendMeshLight,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				o->HiddenMesh);
			b->RenderMesh(
				3,
				576,
				o->Alpha,
				3,
				o->BlendMeshLight,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				532771);
			int BlessedSword01 = 1000;
			float BlessedSword02 = (((int)((BlessedSword01 - WorldTime)) % 1001)) / (double)BlessedSword01;
			(b->BodyLight[0]) = 1.0;
			(b->BodyLight[1]) = 0.89999998;
			(b->BodyLight[2]) = 0.69999999;
			b->RenderMesh(4, 66, o->Alpha, 4, o->BlendMeshLight, BlessedSword02, o->BlendMeshTexCoordV, -1);
			(b->BodyLight[0]) = 0.0;
			(b->BodyLight[1]) = 0.1;
			(b->BodyLight[2]) = 1.0;
			b->RenderMesh(
				5,
				66,
				1.0,
				5,
				1.0,
				o->BlendMeshTexCoordU,
				o->BlendMeshTexCoordV,
				-1);
			}
			break;
		}
	}

}
int main(){
 printf("{\"constants\":{\"light\":%d,\"flareBlue\":%d,\"shiny\":%d},\"frames\":[",BITMAP_LIGHT,BITMAP_FLARE_BLUE,BITMAP_SHINY);
 int ids[]={34,39,49,59,71,72,74};int times[]={0,1,49,50,599,600,749,750,999,1000,1001,1570,2001,6283};
 for(int e:ids)for(int t:times)for(int b=0;b<2;b++){
  fixtureTime=t;WorldTime=(float)t;BMD model;OBJECT object;
  Vector(b?.3f:1.f,b?.6f:1.f,b?.9f:1.f,model.BodyLight);gCloak.info.EffectIndex=e;
  printf("{\"effect\":%d,\"time\":%d,\"body\":[%.9g,%.9g,%.9g],\"calls\":[",e,t,model.BodyLight[0],model.BodyLight[1],model.BodyLight[2]);
  gCloak.RenderCEffect(0,&object,&model);printf("null]},");
 }printf("null]}");}
