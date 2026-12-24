import { makeAutoObservable } from 'mobx';

export class TradeWait {
  until=0;
  constructor(readonly interval:number,readonly now=()=>performance.now()) {
    makeAutoObservable(this,{now:false},{autoBind:true});
  }
  change(){this.until=this.now()+this.interval;}
  remaining(){return Math.max(0,Math.ceil(this.until-this.now()));}
  reset(){this.until=0;}
}

/** Optional GS-specific trade validation. Stock versions use the generated packets. */
export type TradeProfile = {
  accept:(packet:DataView,head:number,open:boolean)=>boolean;
  moneyLimit:number;
  wait:TradeWait;
  partnerLevel:(packet:DataView)=>number;
  prepareButton:(packet:DataView)=>void;
};
export let tradeProfile:TradeProfile|undefined;
export function installTradeProfile(profile:TradeProfile|undefined) { tradeProfile=profile; }
