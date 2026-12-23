import { MuSpriteFrame } from '@/controllers/interface/components/mu_sprite';
import { InventoryFrame, centeredPane } from './pc_windows';
import { Session } from '@/modules/session';
import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { nativeShops as s,nativeExtras as x,nativeFeatures as f } from '../features/net';
import { ItemSerializer } from '@/controllers/item_rules';
import { ItemIcon } from '@/controllers/interface/components/item_icon';
import { itemBaseName } from '../../shared/items/itemsDatabase';
import { useWindowChrome } from '@/controllers/interface/components/mu_window';
import type { Item } from '@/ecs/world';
const n=(value:number)=>value.toLocaleString('vi-VN');
const label=(item:number)=>itemBaseName(Math.floor(item/512),item%512)||`Vật phẩm ${Math.floor(item/512)}:${item%512}`;
const Confirm=observer(({detail,disabled,action}:{detail:string;disabled:boolean;action:()=>unknown})=>{
 const [armed,setArmed]=useState('');return <span className="extra-confirm">{armed===detail&&!disabled&&<span>{detail} <button onClick={()=>setArmed('')}>Hủy</button></span>}<button disabled={disabled} onClick={()=>{if(armed===detail){action();setArmed('');}else setArmed(detail);}}>{armed===detail&&!disabled?'Xác nhận':'Chọn'}</button></span>;
});
const Icon=observer(({item}:{item:Item})=><span className="extra-icon"><ItemIcon item={item}/></span>);
const PcShop=observer(()=><><p>Danh Vọng: {s.pc?n(s.pc.points):'Chưa đồng bộ'} | Mua trong ngày: {s.pc?`${s.pc.bought}/${s.pc.maximum}`:'?'}</p>
 {s.rows.map(row=>{const item=ItemSerializer.DeserializeItem(new Uint8Array(row.item)),price=s.priceFor(row.slot);return <article className="extra-reward" key={row.slot}><Icon item={item}/><strong>{label(item.group*512+item.num)} +{item.lvl??0}</strong><p>{price?price.type===5?`${n(price.value)} WCoinC + ${n(price.second)} Danh Vọng`:`${n(price.value)} Danh Vọng`:'Chờ giá máy chủ'}</p><Confirm detail={`Mua ${label(item.group*512+item.num)} ở ô shop ${row.slot} theo giá hiển thị?`} disabled={!s.canBuyPc(row.slot)} action={()=>s.buyPc(row.slot)}/></article>;})}
 {!s.rows.length&&<p>Danh sách vật phẩm và giá do máy chủ cung cấp.</p>}</>);
const CashShop=observer(()=>{
 const [tab,setTab]=useState<'catalog'|'stored'>('catalog'),[category,setCategory]=useState(-1),[page,setPage]=useState(0),[option,setOption]=useState<Record<number,number>>({}),[recipient,setRecipient]=useState(''),[memo,setMemo]=useState('');
 const [focus,select]=useState<number|null>(null);
 const rows=s.catalog?.packages.filter(p=>category<0||p.category===category)??[],categories=[...new Set(s.catalog?.packages.map(p=>p.category)??[])];
 return <><div className="store-tabs"><button aria-pressed={tab==='catalog'} onClick={()=>setTab('catalog')}>Mua / Tặng</button><button disabled={!s.accepted||!!s.pending} onClick={()=>{setTab('stored');s.queryPage(83,0);}}>Kho CashShop</button><button disabled={!s.accepted||!!s.pending} onClick={()=>{setTab('stored');s.queryPage(71,0);}}>Quà được tặng</button></div>
 {!s.catalog&&<p className="store-empty">{!s.online?'Danh mục sản phẩm hiển thị khi kết nối máy chủ.':s.catalogError||'Đang chờ danh mục đúng phiên bản máy chủ.'}</p>}
 {tab==='catalog'?<><aside className="store-categories">
 {[-1,...categories].map(c=><button key={c} aria-pressed={category===c} onClick={()=>{setCategory(c);setPage(0);select(null);}}>{c===-1?'Tất cả':'Danh mục '+c}</button>)}
 </aside>
 <div className="store-gift">
 <label>Người nhận quà<input disabled={!s.online} placeholder="Để trống nếu mua" maxLength={10} value={recipient} onChange={e=>setRecipient(e.target.value)}/></label>
 <label>Lời nhắn<input disabled={!s.online} maxLength={199} value={memo} onChange={e=>setMemo(e.target.value)}/></label>
 </div>
 <div className="store-grid">
 {rows.slice(page*9,page*9+9).map(p=>{const selected=option[p.main]??0,choices=s.catalog?.products.filter(r=>p.products.includes(r.base)&&p.prices.includes(r.main))??[],variant=choices.find(r=>r.main===selected),price=variant?.price??p.price,coin=p.coin===508?'WCoinC':p.coin===509?'WCoinP':'Goblin Point';
 const detail=`${recipient?`Tặng ${recipient}`:'Mua'}: ${p.name}, lựa chọn ${selected}, ${n(price)} ${coin}${recipient?`, lời nhắn: ${memo}`:''}?`;
 return <div key={p.main} className="store-position">
   <button className="store-tile" title={p.description} aria-label={'Xem '+p.name} onClick={()=>select(p.main)}>
    <strong>{p.name}</strong><Icon item={{group:Math.floor(p.item/512),num:p.item%512}}/><b>{n(price)} {coin}</b><span>Chi tiết</span>
   </button>
   {focus===p.main&&<article className="extra-reward store-detail">
   <button className="detail-close" aria-label="Đóng chi tiết" onClick={()=>select(null)}>×</button><strong>{p.name}</strong><p>{p.description} | {n(price)} {coin}</p>{choices.length>1&&<select aria-label={`Lựa chọn ${p.name}`} value={selected} onChange={e=>setOption({...option,[p.main]:+e.target.value})}><option value={0}>Gói theo giá niêm yết</option>{choices.map(r=><option key={r.main} value={r.main}>{r.quantity} {r.unit}: {n(r.price)}</option>)}</select>}
 <Confirm detail={detail} disabled={!s.accepted||!!s.pending||x.unknown||!s.coinsFresh||!p.sale||!!recipient&&!p.gift} action={()=>s.buyCash(p.main,selected,recipient?{name:recipient,text:memo}:undefined)}/></article>}</div>;})}
 </div><div className="extra-pages store-pages"><button disabled={page===0} onClick={()=>{select(null);setPage(page-1);}}>Trang trước</button><span>{page+1}/{Math.max(1,Math.ceil(rows.length/9))}</span><button disabled={(page+1)*9>=rows.length} onClick={()=>{select(null);setPage(page+1);}}>Trang sau</button></div></>:<div className="store-shelf">
 <p>{s.inventoryType===71?'Quà tặng':'Kho CashShop'} | {s.page?`${s.page.total} vật phẩm, trang ${s.page.page}/${s.page.maximum}`:'Đang tải'}</p>
 {s.stored.map((r,i)=>{const product=s.catalog?.products.find(p=>p.base===r.productBase&&p.main===r.productMain);return <article className="extra-reward" key={`${r.base}:${r.main}`}><strong>{product?.name||`Sản phẩm ${r.productMain}`}</strong>{r.sender&&<p>Từ {r.sender}: {r.text}</p>}<Confirm detail={`Chuyển ${product?.name||r.productMain} vào hành trang?`} disabled={!product||!!s.pending||x.unknown} action={()=>s.claim(i)}/></article>;})}
 <div className="extra-pages"><button disabled={!s.page||s.page.page<=1||!!s.pending} onClick={()=>s.queryPage(s.inventoryType,(s.page?.page??1)-1)}>Trang trước kho</button><button disabled={!s.page||s.page.page>=s.page.maximum||!!s.pending} onClick={()=>s.queryPage(s.inventoryType,(s.page?.page??0)+1)}>Trang sau kho</button></div></div>}
 </>;
});
export const NativeShopWindow=observer(()=>{
 // NewUIInGameShop.h:82-160 and NewUINPCShop.h:43-44.
 const cash=s.mode==='cash',width=cash?640:190,height=429;
 const chrome=useWindowChrome(cash?'muss2-cash':'muss2-pc',{width,height,designScale:cash?1.2:1.6,onClose:s.close});
 if(!s.mode)return null;
 return <section ref={chrome.ref} className="muss2-panel muss2-extra pc-pane pc-service" data-store={s.mode}
    role="dialog" aria-label={cash?'CashShop':'Shop Danh Vọng'}
    style={{...chrome.style,...(chrome.anchored&&centeredPane(width,height))}}
    onPointerDown={e=>{e.stopPropagation();chrome.onPointerDown(e);}}>
   {cash?<MuSpriteFrame file="ingameshop/ingame_shopback.ozj" className="service-frame" width={640} height={429}/>:<InventoryFrame/>}
   <header className="panel-drag">{cash?'CashShop':'Shop Danh Vọng'}</header>
   <div data-no-drag="true">
    <button className="panel-close" aria-label="Đóng shop native" disabled={!!s.pending} onClick={()=>s.close()}>×</button>
    <div className="native-content">
      <div className="store-balance">{s.coins?<>{['WCoinC','WCoinP','GP'].map((coin,i)=><p key={coin}>{coin} <b>{n(s.coins?.[i]??0)}</b></p>)}</>:'Chưa nhận số dư máy chủ'}</div>
      <p role="status" className="store-message">{x.unknown?'Chưa xác định kết quả. Đăng nhập lại để kiểm tra, không gửi lại giao dịch.':s.message}</p>
      {cash?<CashShop/>:<PcShop/>}
    </div>
   </div>
 </section>;
});
export function openNativeShop(kind:'pc'|'cash'){f.open(null);x.open(null);if(Session.isOffline)return s.preview(kind);return kind==='pc'?s.openPc():s.openCash();}
