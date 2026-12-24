// NewUILuckyItemWnd.cpp and ChaosBox.cpp agree on armour 62..72.
// The GS accepts tickets 135..144, one piece per transaction.
export function validLuckyIngredient(kind:number,group:number,id:number){
  return kind===51 ? group===13&&id>=135&&id<=144 : kind===52&&group>=7&&group<=11&&id>=62&&id<=72;
}
