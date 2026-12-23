/** ObjectManager.cpp:1880-1883, current GetMain custom-wing ordinal table. */
const wingItems=[150,151,152,155,156];
export function nativeWingFromAppearance(app:DataView):{group:number;num:number;lvl:number}|undefined {
 if(app.byteLength<18||(app.getUint8(5)&12)!==12||(app.getUint8(9)&7)!==0)return;
 const ordinal=(app.getUint8(17)&30)>>1;
 if(!ordinal||ordinal>wingItems.length)return;
 return {group:12,num:wingItems[ordinal-1],lvl:0};
}
