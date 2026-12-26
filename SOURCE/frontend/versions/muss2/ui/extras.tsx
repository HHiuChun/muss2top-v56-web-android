import { GameOptions, setGameOption, UI_SCALE_MAX, uiScaleFactor } from '@/controllers/settings';
import { isMobileDevice } from '@/controllers/interface/mobile';
import { windowReview } from './touch_review';
import { pcWindows } from './layout';
import { ServiceFrame, PcTabList, PcServiceFrame, centeredPane, usePcPane } from './pc_windows';
import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Hero } from '@/modules/hero';
import { Ecs } from '@/ecs/current';
import { Session } from '@/modules/session';
import { Merchant } from '@/modules/npc_shop';
import { Social } from '@/modules/social/social';
import { Economy } from '@/modules/economy/economy';
import { isKey } from '@/controllers/interface/keyBindings';
import { runInAction } from 'mobx';
import { ItemSerializer } from '@/controllers/item_rules';
import { ItemIcon } from '@/controllers/interface/components/item_icon';
import { useWindowChrome } from '@/controllers/interface/components/mu_window';
import { useEventBus } from '@/controllers/interface/hooks';
import { itemBaseName } from '@versions/shared/items/itemsDatabase';
import type { Item } from '@/ecs/world';
import { nativeCharacter, nativeExtras as x, nativeFeatures as f, nativeInventory, nativeMix as mix } from '../features/net';
import { BANK_JEWELS } from '../features/extras_wire';
import type { ExtraPanel } from '../features/extras';
import type { RewardItem } from '../features/rewards_wire';
import { donationUrl, webCatalog } from '../features/catalog';
import { gradeRecipe } from '../features/grade';
import { useNearbyPlayers } from '../../shared/ui/windows/_shared/nearby_players';
import { NativeShopWindow,openNativeShop } from './shops';

const format = (n: number) => n.toLocaleString('vi-VN');
const duration = (n: number) => `${Math.floor(n / 3600).toString().padStart(2, '0')}:${Math.floor(n % 3600 / 60).toString().padStart(2, '0')}:${(n % 60).toString().padStart(2, '0')}`;
const title: Record<Exclude<ExtraPanel, null>, string> = { menu: 'Chức năng MUSS2.TOP', advanced: 'Chỉ số nâng cao', expansion: 'Mở rộng hành trang', bank: 'Ngân hàng ngọc', ranking: 'Bảng xếp hạng', party: 'Tổ đội', benefits: 'Phúc lợi', weekly: 'Tích tiêu tuần', online: 'Quà trực tuyến', gacha: 'Gacha', refine: 'Tinh luyện Hài Hòa', swap: 'Đổi vật phẩm', account: 'Tài khoản', donate: 'Nạp tiền', loa: 'Loa thông báo', mix: 'Hanzo', events: 'Sự kiện', npc: 'Dịch vụ NPC', grade: 'Chế tác trang bị', guild: 'Cống hiến và cấp Guild', alchemy: 'Chuyển thuộc tính', buff: 'Buff VIP' };
export function openExtra(panel: ExtraPanel) { f.open(null); x.open(panel); }
function itemLabel(index: number, level = 0) { return `${itemBaseName(Math.floor(index / 512), index % 512) || `Vật phẩm ${Math.floor(index / 512)}:${index % 512}`}${level ? ` +${level}` : ''}`; }
const Confirm = observer(({ label, detail = label, disabled = false, action }: { label: string; detail?: string; disabled?: boolean; action: () => unknown }) => {
  const [armedFor, setArmedFor] = useState<string | null>(null), armed = !disabled && armedFor === detail;
  return <span className="extra-confirm">{armed && <span role="status">{detail} <button onClick={() => setArmedFor(null)}>Hủy</button></span>}
    <button disabled={disabled} onClick={() => { if (armed) { action(); setArmedFor(null); } else setArmedFor(detail); }}>{armed ? 'Xác nhận' : label}</button></span>;
});
const ItemRow = observer(({ item }: { item: Item }) => <span className="extra-item"><span className="extra-icon"><ItemIcon item={item} /></span>{itemLabel(item.group * 512 + item.num, item.lvl)}</span>);
const GiftItems = observer(({ items }: { items: RewardItem[] }) => <div className="extra-gifts">{items.map((r, i) => r.index < 0 ? <span key={i}>Phần thưởng theo máy chủ</span> : <ItemRow key={i} item={{ group: Math.floor(r.index / 512), num: r.index % 512, lvl: r.level, luck: !!r.luck, hasSkill: !!r.skill, optionLevel: r.option, excellentFlags: r.excellent, isExcellent: !!r.excellent, isAncient: !!r.set }} />)}</div>);

export const InterfaceSize = observer(()=>{
  const step=GameOptions.uiScale;
  return <div className="interface-size" role="group" aria-label="Tỉ lệ giao diện">
    <span>Giao diện</span>
    <button aria-label="Thu nhỏ giao diện" disabled={step===0} onClick={()=>setGameOption('uiScale',step-1)}>−</button>
    <output>{Math.round(uiScaleFactor(step)*100)}%</output>
    <button aria-label="Phóng to giao diện" disabled={step===UI_SCALE_MAX} onClick={()=>setGameOption('uiScale',step+1)}>+</button>
    <button onClick={()=>setGameOption('uiScale',3)}>Mặc định</button>
  </div>;
});
const Expansion = observer(() => {
  const offer = x.bagOffer;
  if (!offer) return <p>Đang chờ thông tin hành trang từ máy chủ.</p>;
  const cost = format(offer.price) + ' WCoin';
  return <>
    <h3>{Hero.name} · {offer.count}/4 ngăn đã mở</h3>
    {offer.count === 4 ? <p>Đã mở đủ bốn ngăn. Bấm I rồi K để xem.</p> :
      !offer.price ? <p>Máy chủ chưa báo giá mở ngăn tiếp theo.</p> : <>
        <p>Ngăn {offer.count + 1} thêm 32 ô. Giá {cost}.</p>
        <Confirm key={offer.count + '-' + offer.price} label="Mở thêm ngăn"
          detail={'Mở ngăn ' + (offer.count + 1) + ' cho ' + Hero.name + ' với ' + cost + '?'}
          disabled={x.busy} action={() => x.buyBag(offer)} />
      </>}
    {x.busy && !x.pending && <p>Hãy hoàn tất thao tác đang thực hiện và đóng kho, cửa hàng hoặc giao dịch.</p>}
  </>;
});

const statLabels = ['Phản sát thương', 'Sát thương chí mạng', 'Sát thương hoàn hảo', 'Sát thương gấp đôi',
  'Sát thương gấp ba', 'Giảm sát thương', 'Hồi phục HP', 'Bỏ qua phòng thủ'];
const Advanced = observer(() => {
  const stats = nativeCharacter.advanced;
  if (!stats) return <p>Đang chờ chỉ số nhân vật từ máy chủ.</p>;
  return <>
    <h3>{Hero.name} · {stats.level ? 'VIP ' + stats.level : 'Thường'}</h3>
    {stats.expires && <p>Hạn VIP {stats.expires}</p>}
    <table><tbody>{statLabels.map((name, i) => <tr key={name}>
      <td>{name}</td><td style={{ textAlign: 'right', color: stats.values[i] ? '#89ec85' : '#aaa' }}>
        {stats.values[i] ? stats.values[i] + '.00%' : '---'}
      </td>
    </tr>)}</tbody></table>
  </>;
});

const Review = observer(() => {
  const [active,setActive]=useState(windowReview.enabled);
  return <details className="touch-review">
    <summary>Kiểm tra khung cửa sổ</summary>
    <p>Bật đo, mở các cửa sổ rồi trở lại đây xem kết quả. Chỉ lưu số đo trên máy đến khi tải lại trang.</p>
    <button aria-pressed={active} onClick={()=>{windowReview.toggle();setActive(windowReview.enabled);}}>
      {active ? 'Dừng đo' : 'Bắt đầu đo'}
    </button>
    {windowReview.summary().map(line=><p key={line}>{line}</p>)}
  </details>;
});
const Menu = observer(() => <><InterfaceSize/>{isMobileDevice() && <Review/>}<div className="extra-menu"><button disabled={x.busy&&!Session.isOffline} onClick={()=>openNativeShop('pc')}>Shop Danh Vọng</button><button disabled={x.busy&&!Session.isOffline} onClick={()=>openNativeShop('cash')}>CashShop</button>{(Object.keys(title) as Exclude<ExtraPanel, null>[]).filter(p => p !== 'menu' && p !== 'npc').map(p => <button key={p} onClick={() => { if (p === 'mix') mix.open(2); openExtra(p); }}>{title[p]}</button>)}<button disabled={!x.online} onClick={() => x.buffNpc()}>Buff NPC miễn phí</button><button disabled={!x.online || x.autoHP === null} onClick={() => x.toggleAutoHP()}>Tự dùng HP: {x.autoHP === null ? 'Chờ đồng bộ' : x.autoHP ? 'Bật' : 'Tắt'}</button></div></>);
const Bank = observer(() => {
  const [type, setType] = useState(0), [count, setCount] = useState(1), [choice, setChoice] = useState('');
  const items = nativeInventory().filter(i => i.slot >= 12), selected = items.find(i => `${i.slot}|${i.fingerprint}` === choice);
  return <><p>Gửi nguyên vật phẩm ngọc trong hành trang. Số dư dưới đây do máy chủ xác nhận.</p>
    <div className="pc-jewels">{BANK_JEWELS.map((name,i)=>{
      const index=[7181,7182,7184,7190,7199,7209,7210,6159,7211,7212][i];
      return <button key={name} aria-pressed={i===type} onClick={()=>setType(i)} aria-label={name}>
        <span className="extra-icon"><ItemIcon item={{group:Math.floor(index/512),num:index%512,lvl:0}}/></span>
        <span>{name}</span><b>{x.bank?format(x.bank[i]??0):'?'}</b></button>;
    })}</div>
    {!x.bank && <p role="status">Chưa nhận dữ liệu ngân hàng ngọc từ máy chủ.</p>}
    <label>Ngọc muốn rút<select value={type} onChange={e => setType(+e.target.value)}>{BANK_JEWELS.map((n, i) => <option key={n} value={i}>{n}</option>)}</select></label>
    <label>Số lượng<select value={count} onChange={e => setCount(+e.target.value)}>{[1, 10, 20, 30, 99].map(n => <option key={n} value={n}>{n === 99 ? '10 viên rời' : n === 1 ? '1 viên' : `Bó ${n} viên`}</option>)}</select></label>
    <Confirm label="Rút ngọc" detail={`Rút ${count === 99 ? 10 : count} ngọc ${BANK_JEWELS[type]}?`} disabled={x.busy || !x.bank || x.bank[type] < (count === 99 ? 10 : count)} action={() => x.withdraw(type, count)} />
    <label>Vật phẩm gửi<select value={choice} onChange={e => setChoice(e.target.value)}><option value="">Chọn ô hành trang</option>{items.map(i => <option key={i.slot} value={`${i.slot}|${i.fingerprint}`}>Ô {i.slot}: {itemLabel(i.type, i.level)}</option>)}</select></label>
    <Confirm label="Gửi ngọc" detail={selected ? `Gửi toàn bộ ${itemLabel(selected.type, selected.level)} ở ô ${selected.slot}?` : ''} disabled={x.busy || !x.bank || !selected} action={() => selected && x.deposit(selected.slot, selected.fingerprint)} />
  </>;
});
const Ranking = observer(() => {
  const [cls, setClass] = useState(0), rank = x.ranking;
  return <><div className="rank-options"><label>Nghề<select value={cls} onChange={e => { setClass(+e.target.value); x.queryRank(x.rankingAsked < 0 ? 0 : x.rankingAsked, +e.target.value); }}>{['Tất cả', 'Pháp sư', 'Kiếm sĩ', 'Tiên nữ', 'Đấu sĩ', 'Chúa tể'].map((n, i) => <option value={i} key={n}>{n}</option>)}</select></label>
    <div className="extra-pages"><button disabled={x.rankingAsked <= 0} onClick={() => x.queryRank(x.rankingAsked - 1, cls)}>Trước</button><span>Bảng {Math.max(0, x.rankingAsked) + 1} / {x.rankingCount || '?'}</span><button disabled={x.rankingAsked + 1 >= x.rankingCount} onClick={() => x.queryRank(x.rankingAsked + 1, cls)}>Sau</button></div>
    </div><div className="rank-body">{rank ? <><h3>{rank.name}</h3><table><thead><tr><th>Hạng</th><th>Nhân vật</th><th>{rank.column1}</th><th>{rank.column2}</th></tr></thead><tbody>{rank.rows.map((r, i) => <tr key={i}><td>{i + 1}</td><td>{r.name}</td><td>{format(r.value)}</td><td>{r.extra}</td></tr>)}</tbody></table></> : <p>Đang chờ bảng xếp hạng từ máy chủ.</p>}</div>
  </>;
});
const Party = observer(() => {
  const [password, setPassword] = useState('');
  const nearby = useNearbyPlayers(), candidates = nearby.filter(p => !Social.partyMembers.some(m => m.name === p.name));
  const members = Social.partyMembers;
  const [selection, select] = useState('');
  const member = members.find(row => row.name === selection) ?? members[0];
  return <>
    {member ? <>
      <div className="party-row party-label"><span>Thành viên</span><span>Cấp / RS</span><span>HP</span></div>
      {members.map(r => <button className="party-row" key={r.index} aria-pressed={member === r} onClick={() => select(r.name)}>
        <span>{r.name}</span><span>{r.level ?? '?'} / {r.resets ?? '?'}</span>
        <span>{r.maximumHealth ? Math.min(100, Math.max(0, Math.round(100 * r.currentHealth / r.maximumHealth))) + '%' : '?'}</span>
      </button>)}
      <div className="party-location">Map {member.mapId} ({member.x}, {member.y})
        {(Social.isPartyLeader || member.name === Hero.name) &&
          <Confirm key={member.name + member.index} label={member.name === Hero.name ? 'Rời nhóm' : 'Loại'}
            detail={'Xác nhận rời/loại ' + member.name + '?'} action={() => Social.partyKick(member.index)} />}
      </div>
    </> : <p className="party-empty">Chưa có tổ đội</p>}
    <label>Mật khẩu<input aria-label="Mật khẩu nhóm" type="password" autoComplete="off" maxLength={10} value={password} onChange={e => setPassword(e.target.value)} /></label>
    {!Social.inParty ? <button disabled={!x.online || !password} onClick={() => { x.partyCreate(password); setPassword(''); }}>Tạo nhóm</button> : <>
      {Social.isPartyLeader && <><button disabled={!password} onClick={() => { x.partyPassword(password); setPassword(''); }}>Đổi mật khẩu nhóm</button><button onClick={() => x.partyShare(!x.share)} disabled={x.share === null}>{x.share ? 'Tắt chia đội' : 'Bật chia đội'}</button></>}
      <Confirm label="Triệu hồi tổ đội" detail="Dùng vé triệu hồi theo điều kiện và phí của máy chủ?" disabled={!x.online} action={() => x.partyRecall()} />
    </>}
    {x.recall && <article className="extra-invite"><p>{x.recall.inviter} mời bạn đến map {x.recall.map}, tọa độ {x.recall.x}, {x.recall.y}.</p><button disabled={!x.recallActive} onClick={() => x.acceptRecall()}>{x.recall.accepted ? 'Đã gửi chấp nhận' : x.recallActive ? 'Chấp nhận triệu hồi' : 'Lời mời đã hết hạn'}</button></article>}
    {candidates.length > 0 && <h3>Người chơi ở gần</h3>}{candidates.length ? candidates.map(p => <p key={p.netId}>{p.name} <button disabled={!x.online || (Social.inParty && !Social.isPartyLeader) || Social.partyMembers.length >= 10} onClick={() => Social.partyInvite(p)}>Mời nhóm</button> <button disabled={!x.online || Economy.tradeOpen} onClick={() => Economy.requestTrade(p)}>Giao dịch</button>{Economy.shopTitles.has(p.netId) && <button disabled={!x.online} onClick={() => Economy.browseShop(p)}>Xem cửa hàng</button>}</p>) : null}
  </>;
});
export const NativePartyWindow = observer(() => {
  useEventBus('keyPressed', key => { if (isKey('party', key) && Ecs.world?.playerEntity) runInAction(() => Social.partyWindowEnabled = !Social.partyWindowEnabled); });
  return null;
});
const Online = observer(() => {
  const rules = x.rewards.get('online'), status = x.counters.get('9:0');
  if (rules?.kind !== 'online' || !status) return <p>Đang chờ điều kiện và thời gian trực tuyến từ máy chủ.</p>;
  return <><p>Yêu cầu VIP: {rules.vip}, Reset: {rules.reset}, Guild: {rules.guild ? 'Có' : 'Không'}. Đã trực tuyến {format(Math.floor(status.extra / 60))} phút.</p>{rules.times.map((t, i) => <p key={i}>{t} phút <Confirm label={status.value & (1 << i) ? 'Đã nhận' : 'Nhận quà'} disabled={x.busy || !!(status.value & (1 << i)) || status.extra < t * 60} detail={`Nhận quà trực tuyến mốc ${t} phút?`} action={() => x.claimOnline(i)} /></p>)}</>;
});
const Rewards = observer(({ weekly = false }: { weekly?: boolean }) => {
  const [code, setCode] = useState(''), [kind, setKind] = useState<'purchase' | 'daily'>('purchase');
  const data = x.rewards.get(weekly ? 'weekly' : kind), status = x.counters.get(weekly ? '10:1' : kind === 'purchase' ? '24:16' : '24:97'), referral = x.rewards.get('referral');
  const [tab,choose]=useState(0);
  return <><PcTabList names={weekly?['Tích tiêu tuần']:['Tích nạp','Nạp hằng ngày','Giftcode','Giới thiệu','Quà sự kiện']} value={tab}
    onSelect={i=>{ if(i<2) setKind(i===0?'purchase':'daily');choose(i); }}/>
    {!weekly && tab===2 && <><label>Giftcode<input maxLength={20} value={code} onChange={e => setCode(e.target.value)} /></label><button disabled={!x.online || !code} onClick={() => { x.giftCode(code); setCode(''); }}>Đổi giftcode</button></>}
    {tab<2 && <div key={tab}>
    {status && <p>Tổng được ghi nhận: {format(status.extra)}</p>}
    {data && (data.kind === 'purchase' || data.kind === 'daily' || data.kind === 'weekly') ? data.rows.map((r, i) => <article className="extra-reward" key={r.amount}><strong>Mốc {format(r.amount)}</strong><GiftItems items={r.items} /><Confirm label="Nhận thưởng" detail={`Nhận thưởng mốc ${format(r.amount)}?`} disabled={x.busy || !status || status.extra < r.amount || (kind === 'daily' && !weekly ? status.value >= r.amount : !!(status.value & (1 << (data.kind === 'weekly' ? data.rows[i].id : i))))} action={() => x.claimTier(weekly ? 'weekly' : kind, r.amount)} /></article>) : <p>Chưa nhận danh sách phần thưởng từ máy chủ.</p>}
    </div>}
    {!weekly && tab===3 && !referral && <p>Đang chờ dữ liệu giới thiệu từ máy chủ.</p>}
    {!weekly && tab===3 && referral?.kind === 'referral' && <article><h3>Giới thiệu bạn bè</h3><p>Mã: {referral.code} | Đã mời: {referral.invited} | Tổng: {format(referral.total)} | Đã rút: {format(referral.withdrawn)}</p><Confirm label="Rút thưởng giới thiệu" disabled={x.busy} action={() => x.claimReferral()} /><table><tbody>{referral.rows.map((r, i) => <tr key={i}><td>{r.name}</td><td>{format(r.amount)}</td></tr>)}</tbody></table></article>}
    {!weekly && tab===4 && <article><h3>Quà sự kiện tích nạp / tích tiêu</h3><p>Số lượt và phần thưởng áp dụng theo sự kiện đang mở trên máy chủ.</p>{([{ id: 1, sub: 0x30, label: 'Quà tích nạp sự kiện' }, { id: 3, sub: 0x31, label: 'Quà tích tiêu sự kiện' }]).map(r => { const counter = x.counters.get(`24:${r.sub}`); return <p key={r.id}>{r.label}: {counter ? format(counter.extra) : 'Chưa đồng bộ'} lượt <Confirm label="Nhận quà sự kiện" detail={`Nhận ${r.label.toLocaleLowerCase('vi-VN')} theo cấu hình hiện tại?`} disabled={x.busy || !counter || counter.extra < 1} action={() => x.claimEventReward(r.id)} /></p>; })}</article>}
  </>;
});
const Gacha = observer(() => {
  const [group, setGroup] = useState(0), config = webCatalog.gacha[group], state = x.gacha?.[group];
  if (!config) return <p>{webCatalog.error || 'Đang tải cấu hình gacha.'}</p>;
  return <><PcTabList names={webCatalog.gacha.map(r=>r.name)} value={group} onSelect={setGroup}/>
    <h3>{config.name}</h3><p>Lượt hiện có: {state?.turns ?? '?'} | Đã quay: {state?.rolled ?? '?'}</p>
    <div className="extra-pages">{[1, 5, 10].map((n, i) => <div key={n}><Confirm label={`Quay ${n} lượt`} disabled={x.busy || !state || state.turns < n} action={() => x.rollGacha(config.id, n)} />{config.allowBuy && <Confirm label={`Mua ${n} lượt`} detail={`Mua ${n} lượt với ${format(config.prices[i])} WCoinC?`} disabled={x.busy || !state} action={() => x.buyGacha(config.id, n, config.allowBuy)} />}</div>)}</div>
    <h3>Kết quả từ máy chủ</h3>{x.gifts.map((r, i) => r.isItem ? <ItemRow key={i} item={ItemSerializer.DeserializeItem(new Uint8Array(r.item))} /> : <span key={i}>Phần thưởng #{r.slot} </span>)}
    <h3>Danh sách phần thưởng</h3><div className="pc-prizes">{config.items.map((r,i)=>
      <div key={i}>{r.hidden?'Thông tin ẩn':r.index>=0?<ItemRow item={{group:Math.floor(r.index/512),num:r.index%512,lvl:r.level}}/>:
        r.turns?format(r.turns)+' lượt':r.wc?format(r.wc)+' WCoinC':format(r.points)+' PCPoint'}</div>)}</div>
  </>;
});
const ItemService = observer(({ kind }: { kind: 'swap' | 'refine' }) => {
  const [choice, setChoice] = useState(''), [output, setOutput] = useState(0), items = nativeInventory().filter(i => i.slot >= 12), selected = items.find(i => `${i.slot}|${i.fingerprint}` === choice);
  const matches = !!selected && selected.slot === x.selected?.slot && selected.fingerprint === x.selected?.fingerprint && x.selected?.kind === kind;
  return <><div className="pc-source-slot">{selected?<ItemIcon item={{group:Math.floor(selected.type/512),num:selected.type%512,lvl:selected.level}}/>:<span>Vật phẩm</span>}</div>
    <label>Vật phẩm<select value={choice} onChange={e => setChoice(e.target.value)}><option value="">Chọn ô hành trang</option>{items.map(i => <option key={i.slot} value={`${i.slot}|${i.fingerprint}`}>Ô {i.slot}: {itemLabel(i.type, i.level)}</option>)}</select></label><button disabled={x.busy || !selected} onClick={() => selected && x.selectItem(kind, selected.slot, selected.fingerprint)}>Kiểm tra vật phẩm</button>
    {kind === 'refine' ? <><p>Máy chủ xác định loại Hài Hòa: {matches ? x.refineType ?? 'Chưa xác nhận' : 'Chưa xác nhận'}. Mỗi thao tác áp dụng phí/ngọc theo cấu hình máy chủ.</p>{['Thêm dòng Hài Hòa', 'Xóa dòng Hài Hòa', 'Tinh luyện bằng đá cấp thấp', 'Tinh luyện bằng đá cấp cao'].map((n, i) => <p key={n}><Confirm label={n} detail={`${n} cho ${selected ? itemLabel(selected.type, selected.level) : 'vật phẩm đã chọn'} ở ô ${selected?.slot ?? '?'}?`} disabled={x.busy || !matches || !x.selectionValid || x.refineType === null} action={() => x.refine(i, selected)} /></p>)}</> : x.swap && x.selectionValid && matches ? <><p>Yêu cầu VIP: {x.swap.vip} | {format(x.swap.wc)} WCoinC | {format(x.swap.wp)} WCoinP | {format(x.swap.zen)} Zen</p><label>Nhận vật phẩm<select value={output} onChange={e => setOutput(+e.target.value)}>{x.swap.rows.map((r, i) => <option key={r.index} value={i}>{itemLabel(ItemSerializer.DeserializeItem(new Uint8Array(r.item)).group * 512 + ItemSerializer.DeserializeItem(new Uint8Array(r.item)).num)}</option>)}</select></label><Confirm label="Đổi vật phẩm" detail={`Tiêu vật phẩm gốc ở ô ${selected?.slot} và phí để đổi kết quả đã chọn (${output + 1})?`} disabled={x.busy || !x.swap.rows[output]} action={() => { const row = x.swap?.rows[output]; if (row) x.swapItem(row.index, selected); }} /></> : <p>Chờ máy chủ xác nhận công thức cho đúng ô vật phẩm.</p>}
  </>;
});
const Account = observer(({ start = 0 }: { start?: number }) => {
  const [old, setOld] = useState(''), [next, setNext] = useState(''), [personal, setPersonal] = useState(''), [name, setName] = useState(''), [code, setCode] = useState(''), [lock, setLock] = useState(''), [cls, setClass] = useState(0);
  const [tab,choose]=useState(start);
  return <><PcTabList names={['Mật khẩu','Đổi tên','Giới thiệu','Khóa đồ','Đổi nghề']} value={tab} onSelect={choose}/>
    <p>Khóa vật phẩm: {x.itemLocked === null ? 'Chưa đồng bộ' : x.itemLocked ? 'Đang khóa' : 'Đang mở'}</p>
    {tab===0 && <div key={0}>
    <label>Mật khẩu hiện tại<input type="password" autoComplete="current-password" maxLength={10} value={old} onChange={e => setOld(e.target.value)} /></label><label>Mật khẩu mới<input type="password" autoComplete="new-password" maxLength={10} value={next} onChange={e => setNext(e.target.value)} /></label><label>Mã cá nhân<input type="password" autoComplete="off" inputMode="numeric" maxLength={7} value={personal} onChange={e => setPersonal(e.target.value)} /></label>
    <Confirm label="Đổi mật khẩu" disabled={!x.online || !old || !next || personal.length !== 7} action={() => { x.changePassword(old, next, personal); setOld(''); setNext(''); setPersonal(''); }} />
    </div>}
    {tab===1 && <div key={1}>
    <label>Tên nhân vật mới<input maxLength={10} value={name} onChange={e => setName(e.target.value)} /></label><Confirm label="Đổi tên nhân vật" detail={`Đổi tên thành ${name}, áp dụng phí và điều kiện của server?`} disabled={!x.online || !/^[A-Za-z0-9]{4,10}$/.test(name)} action={() => { x.rename(name); setName(''); }} />
    </div>}
    {tab===2 && <div key={2}>
    <label>Mã giới thiệu<input maxLength={20} value={code} onChange={e => setCode(e.target.value)} /></label><Confirm label="Áp dụng mã giới thiệu" disabled={!x.online || !code || !!x.referralApplied} action={() => x.applyReferral(code)} /><p>Mã đã áp dụng: {x.referralApplied || 'Chưa có'}</p>
    </div>}
    {tab===3 && <div key={3}>
    <label>Mã khóa vật phẩm<input type="password" autoComplete="off" inputMode="numeric" maxLength={10} value={lock} onChange={e => setLock(e.target.value)} /></label><Confirm label={x.itemLocked ? 'Mở khóa vật phẩm' : 'Khóa vật phẩm'} disabled={!x.online || !/^\d{4,10}$/.test(lock)} action={() => { x.lockItems(lock); setLock(''); }} />
    </div>}
    {tab===4 && <div key={4}>
    <label>Nghề muốn đổi<select value={cls} onChange={e => setClass(+e.target.value)}>{['Pháp sư', 'Kiếm sĩ', 'Tiên nữ', 'Đấu sĩ', 'Chúa tể'].map((n, i) => <option key={n} value={i}>{n}</option>)}</select></label><p>Tháo toàn bộ trang bị trước khi đổi nghề. Máy chủ kiểm tra phí, điều kiện và yêu cầu đăng nhập lại.</p><Confirm label="Đổi nghề" disabled={x.busy || nativeInventory().some(i => i.slot < 12)} action={() => x.changeClass(cls)} />
    </div>}
  </>;
});
const Donate = observer(() => {
  const [amount, setAmount] = useState(50000), [qr, setQr] = useState<string | null>(null), config = webCatalog.donation;
  const [tab,choose]=useState(0);
  return <><PcTabList names={['Chuyển khoản','Lịch sử']} value={tab} onSelect={choose}/>
    {tab===0 && <>{config ? <><p>{config.bank} | {config.number} | {config.accountName}</p><label>Số tiền (VND)<input type="number" min={config.minimum} step={1000} value={amount} onChange={e => { setAmount(+e.target.value); setQr(null); }} /></label><button disabled={!x.online || !donationUrl(config, amount, Session.username)} onClick={() => setQr(donationUrl(config, amount, Session.username))}>Tạo mã QR</button>{qr && <img className="donation-qr" src={qr} alt="Mã QR chuyển khoản" referrerPolicy="no-referrer" />}</> : <p>Chức năng chuyển khoản chưa được máy chủ cấu hình.</p>}</>}
    {tab===1 && <>    <h3>Lịch sử từ máy chủ</h3>{x.history ? <table><thead><tr><th>Mã</th><th>VND</th><th>Trạng thái</th><th>Thời gian</th></tr></thead><tbody>{x.history.map(r => <tr key={r.id}><td>{r.id}</td><td>{format(r.money)}</td><td>{r.success ? 'Hoàn tất' : 'Chờ xử lý'}</td><td>{new Date(r.createdAt * 1000).toLocaleString('vi-VN')}</td></tr>)}</tbody></table> : <p>Đang chờ lịch sử giao dịch.</p>}</>}
  </>;
});
const Loa = observer(() => { const [text, setText] = useState(''); return <><p>Máy chủ kiểm tra vật phẩm/phí Loa theo cấu hình hiện có.</p><textarea aria-label="Nội dung Loa" value={text} maxLength={99} onChange={e => setText(e.target.value)} /><Confirm label="Gửi Loa" detail={text} disabled={!x.online || !text} action={() => { x.announce(text, 0xffffffff); setText(''); }} /></>; });
const Hanzo = observer(() => {
  const [choice, setChoice] = useState(''), [result, setResult] = useState(0), items = nativeInventory().filter(i => i.slot >= 12), selected = items.find(i => `${i.slot}|${i.fingerprint}` === choice), q = mix.quote;
  return <><div className="pc-tab-list">{['Thêm Excellent', 'Thêm Luck', 'Tiến cấp'].map((n, i) => <button key={n} aria-pressed={mix.mode === i} disabled={x.busy} onClick={() => { mix.open(i); setChoice(''); setResult(0); }}>{n}</button>)}</div>
    {!mix.capability && <p role="status">Đang chờ GameServer xác nhận phiên bản Hanzo.</p>}
    <label>Vật phẩm<select value={choice} onChange={e => setChoice(e.target.value)}><option value="">Chọn vật phẩm</option>{items.map(i => <option key={i.slot} value={`${i.slot}|${i.fingerprint}`}>Ô {i.slot}: {itemLabel(i.type, i.level)}</option>)}</select></label><button disabled={x.busy || !mix.capability || !selected} onClick={() => selected && mix.select(selected.slot, selected.fingerprint)}>Lấy công thức theo vật phẩm</button>
    {q && q.recipe.id !== 255 ? <><p>Tỷ lệ: {q.recipe.rate}% | Reset tối thiểu: {q.recipe.resets} | Cấp vật phẩm: +{q.recipe.level} | Excellent: {q.recipe.excellent} | Đồ thần: {q.recipe.allowSet ? 'Cho phép' : 'Không cho phép'}</p>
      <h3>Nguyên liệu theo máy chủ</h3>{q.recipe.materials.filter(r => r.index >= 0 && r.count).map((r, i) => <p key={i}>{r.count} × {itemLabel(r.index, Math.max(0, r.level))}{r.level === -1 ? ' (mọi cấp)' : ''}</p>)}
      {mix.mode === 2 && <><p>Giảm cấp: {q.levelLoss}; Luck: {q.luckLoss ? 'Bị xóa' : 'Theo công thức'}; Excellent giảm: {q.excellentLoss} dòng.</p>{mix.clean && <p>Tiến cấp sạch: không giữ dòng Luck/Excellent cũ.</p>}<label>Kết quả<select value={result} onChange={e => setResult(+e.target.value)}>{q.results.map((r, i) => <option key={i} value={i}>{r.index < 0 ? 'Không có kết quả' : itemLabel(r.index)} | Nghề {r.cls}</option>)}</select></label></>}
      {!mix.materialsReady && <p>Chưa đủ nguyên liệu trong hành trang. Số dư ngân hàng ngọc không được dùng trực tiếp.</p>}
      <Confirm label="Chế tác Hanzo" detail={`Chế tác ${selected ? itemLabel(selected.type, selected.level) : 'vật phẩm'} ở ô ${selected?.slot ?? '?'}, kết quả ${result + 1}, theo công thức máy chủ?`} disabled={!mix.ready || !mix.materialsReady || !selected || selected.slot !== mix.selected?.slot || selected.fingerprint !== mix.selected?.fingerprint} action={() => mix.upgrade(result, -1, selected)} />
    </> : <p>Chọn vật phẩm rồi lấy công thức. Công thức cũ hoặc của ô khác không cho phép chế tác.</p>}
  </>;
});
const Events = observer(() => {
  const tab=x.eventPage;
  const choose=(page:number)=>x.openEvents(page);
  const focus=x.eventFocus;
  const rows=x.eventRows?.filter(r=>focus===null || r.index===focus);
  const label=(index:number)=>webCatalog.eventNames[index] || ['Blood Castle','Devil Square','Chaos Castle'][index] || 'Sự kiện '+index;
  const tabs=x.panel==='events';
  return <>
    {tabs && <PcTabList names={['Đăng ký','Thời gian','Xếp hạng']} value={tab} onSelect={choose}/>}
    {(!tabs || tab===0) && <><p>Điều kiện đăng ký, thời gian và phần thưởng do GameServer hiện tại quyết định.</p><Confirm label={`Đăng ký ${webCatalog.eventNames[4] || 'Thần Ma Chiến'}`} disabled={!x.online} action={() => x.joinEvent(1)} /><Confirm label={`Đăng ký ${webCatalog.eventNames[3] || 'BsV'}`} disabled={!x.online} action={() => x.joinEvent(2)} /><button onClick={() => { x.open(null); f.open('calendar'); }}>Lịch sự kiện cả ngày</button></>}
    {(!tabs || tab===1) && <div className="quick-times" key={focus ?? 'all'}>
      {focus!==null && <><h3>{label(focus)}</h3><button onClick={()=>choose(1)}>Tất cả sự kiện</button></>}
      <button disabled={!x.online} onClick={() => x.queryEvents()}>Làm mới giờ sự kiện / boss</button>
      {rows?.map(r => <article key={r.index} data-event-id={r.index}>
        {focus===null && <strong>{label(r.index)}</strong>}
        <span>{r.time < 0 ? 'Đã đóng' : r.time === 0 ? 'Đang diễn ra' : duration(r.time)}</span>
        <Confirm label="Đến nơi" disabled={!x.online || r.time < 0 || r.time > 300}
          detail={'Di chuyển đến '+label(r.index)+' theo điều kiện của máy chủ?'} action={() => x.warpEvent(r.index)} />
      </article>)}
      {!rows?.length && <p role="status">{!x.online ? 'Vào Sub PK để xem giờ mở và di chuyển đến sự kiện.' :
        rows ? 'Máy chủ chưa công bố giờ mở.' : 'Đang chờ giờ sự kiện từ máy chủ.'}</p>}
      <button onClick={() => { x.open(null); f.open('calendar'); }}>Lịch sự kiện cả ngày</button>
    </div>}
    {(!tabs || tab===2) && <>{!x.warRanks.size && <p>Chưa có dữ liệu xếp hạng sự kiện.</p>}  {[...x.warRanks.values()].map(board => <article key={board.kind}><h3>{webCatalog.eventNames[board.kind === 'tm' ? 4 : 3] || board.kind}</h3>{board.kind === 'tm' && <p>Thiên Thần: {board.blue} | Ác Quỷ: {board.red}</p>}<table><thead><tr><th>Hạng</th><th>Nhân vật</th><th>Hạ gục</th><th>Đội</th></tr></thead><tbody>{board.rows.map((r, i) => <tr key={r.name}><td>{i + 1}</td><td>{r.name}</td><td>{r.kills}</td><td>{r.team === 1 ? 'Thiên Thần' : r.team === 2 ? 'Ác Quỷ' : ''}</td></tr>)}</tbody></table></article>)}</>}
  </>;
});
const Grade = observer(() => {
  const [choices, setChoices] = useState(['', '', '']), [guard, setGuard] = useState(true), items = nativeInventory().filter(i => i.slot >= 12), catalog = webCatalog.grade;
  const selected = choices.map(c => items.find(i => `${i.slot}|${i.fingerprint}` === c));
  const selectedItems = selected.filter((i): i is NonNullable<typeof i> => !!i), recipe = catalog && selectedItems.length === 3 ? gradeRecipe(catalog, selectedItems) : null;
  return <>{!catalog ? <p>Chưa tải được công thức chế tác trang bị.</p> : <>
    {['Vật phẩm chính', 'Vật phẩm phụ 1', 'Vật phẩm phụ 2'].map((name, n) => <label key={name}>{name}<select value={choices[n]} onChange={e => setChoices(choices.map((v, i) => i === n ? e.target.value : v))}><option value="">Chọn ô hành trang</option>{items.map(i => <option key={i.slot} value={`${i.slot}|${i.fingerprint}`}>Ô {i.slot}: {itemLabel(i.type, i.level)}</option>)}</select></label>)}
    {recipe ? <><p>Kết quả: {itemLabel(recipe.target)} | Tỷ lệ: {recipe.rate}%</p><p>Phí: {format(recipe.zen)} Zen + {format(recipe.wc)} WCoinC</p><p>Vật phẩm phụ: cấp +{recipe.subLevel}, {recipe.subExcellent} dòng Excellent, hạng {recipe.subGrade} trở lên.</p>
      {recipe.material >= 0 && recipe.materialCount > 0 && <p>Nguyên liệu: {recipe.materialCount} × {itemLabel(recipe.material)}</p>}
      <label>Giữ thuộc tính gốc<input type="checkbox" checked={guard} onChange={e => setGuard(e.target.checked)} /></label>{guard && recipe.guard >= 0 && recipe.guardCount > 0 && <p>Cần thêm {recipe.guardCount} × {itemLabel(recipe.guard)} để giữ thuộc tính.</p>}
      <Confirm label="Chế tác trang bị" detail={`Tiêu hai vật phẩm phụ, nguyên liệu và phí theo công thức để chế tác ${itemLabel(recipe.target)}?`} disabled={x.busy} action={() => x.gradeMix(catalog, selectedItems, guard)} />
    </> : <p>Chọn ba vật phẩm ở ba ô khác nhau, đúng nhóm, cấp, dòng Excellent và hạng trong công thức.</p>}
  </>}</>;
});
const NpcMenu = observer(() => {
  const npc = x.npc;
  if (!npc) return <p>Đến gần NPC và chọn lại.</p>;
  return <><h3>{npc.name}</h3>{npc.npcType === 580 ? <Events /> : <><button onClick={() => { x.open(null); Merchant.talkToNpc(npc, true); }}>Cửa hàng</button>
    {npc.npcType === 251 && <div className="extra-menu"><button disabled={x.busy} onClick={() => openExtra('grade')}>Chế tác trang bị</button>{['Tiến cấp', 'Thêm Luck', 'Thêm Excellent'].map((n, i) => <button key={n} disabled={x.busy} onClick={() => { mix.open(2 - i); openExtra('mix'); }}>{n}</button>)}</div>}
    {npc.npcType === 244 && <Confirm label="Đổi Excellent" disabled={x.busy} action={() => { x.tradeBot(); x.open(null); }} />}
  </>}</>;
});
const GuildUpgrade = observer(() => {
  const [tab, setTab] = useState<'members' | 'ranking' | 'materials' | 'shop'>('members'), [choice, setChoice] = useState('');
  const data = x.guild.get(tab), me = x.guild.get('me'), items = nativeInventory().filter(i => i.slot >= 12), selected = items.find(i => `${i.slot}|${i.fingerprint}` === choice);
  return <><p>Cấp Guild: {me?.kind === 'me' ? me.level : '?'} | Điểm cống hiến của bạn: {me?.kind === 'me' ? format(me.devote) : '?'}</p>
    <div className="extra-pages">{([{ id: 'members', text: 'Guild của tôi', type: 2 }, { id: 'ranking', text: 'Xếp hạng Guild', type: 1 }, { id: 'materials', text: 'Cống hiến', type: 3 }, { id: 'shop', text: 'Cửa hàng Guild', type: 4 }] as const).map(t => <button key={t.id} aria-pressed={tab === t.id} onClick={() => { setTab(t.id); x.queryGuild(t.type); }}>{t.text}</button>)}</div>
    {!data ? <p>Chưa nhận dữ liệu từ máy chủ. Nhân vật cần có Guild để sử dụng cống hiến và cửa hàng.</p> : data.kind === 'members' ? <><p>Tổng cống hiến: {format(data.total)} | Mốc tiếp theo: {format(data.next)} | Cấp: {data.level}</p><table><thead><tr><th>Thành viên</th><th>Trạng thái</th><th>Cống hiến</th></tr></thead><tbody>{data.rows.map(r => <tr key={r.name}><td>{r.name}</td><td>{r.status ? 'Trực tuyến' : 'Ngoại tuyến'}</td><td>{format(r.devote)}</td></tr>)}</tbody></table></> : data.kind === 'ranking' ? <table><thead><tr><th>Hạng</th><th>Guild</th><th>Chủ Guild</th><th>Cấp</th><th>Cống hiến</th></tr></thead><tbody>{data.rows.map((r, i) => <tr key={r.name}><td>{i + 1}</td><td>{r.name}</td><td>{r.master}</td><td>{r.level}</td><td>{format(r.devote)}</td></tr>)}</tbody></table> : data.kind === 'materials' ? <>
      <table><thead><tr><th>Vật phẩm</th><th>Điểm</th></tr></thead><tbody>{data.rows.map((r, i) => <tr key={i}><td>{itemLabel(r.item, r.level)}</td><td>{format(r.devote)}</td></tr>)}</tbody></table><label>Vật phẩm cống hiến<select value={choice} onChange={e => setChoice(e.target.value)}><option value="">Chọn ô hành trang</option>{items.filter(i => data.rows.some(r => r.item === i.type && r.level === i.level)).map(i => <option key={i.slot} value={`${i.slot}|${i.fingerprint}`}>Ô {i.slot}: {itemLabel(i.type, i.level)}</option>)}</select></label><Confirm label="Cống hiến vật phẩm" detail={selected ? `Tiêu ${itemLabel(selected.type, selected.level)} ở ô ${selected.slot} để nhận điểm cống hiến?` : ''} disabled={x.busy || !selected} action={() => selected && x.guildDonate(selected.slot, selected.fingerprint)} />
    </> : data.kind === 'shop' ? data.rows.map((r, i) => <article className="extra-reward" key={i}><ItemRow item={{ group: Math.floor(r.item / 512), num: r.item % 512, lvl: r.level }} /><p>Cấp Guild {r.requiredLevel} | {format(r.devote)} điểm | {format(r.wc)} WCoinC | {format(r.zen)} Zen</p><Confirm label="Mua vật phẩm" detail={`Mua ${itemLabel(r.item, r.level)} với ${format(r.devote)} điểm, ${format(r.wc)} WCoinC và ${format(r.zen)} Zen?`} disabled={x.busy || me?.kind !== 'me' || me.level < r.requiredLevel || me.devote < r.devote || Hero.money < r.zen} action={() => x.guildBuy(i)} /></article>) : null}
  </>;
});
const Alchemy = observer(() => {
  const [choices, setChoices] = useState(['', '']), items = nativeInventory().filter(i => i.slot >= 12), selected = choices.map(c => items.find(i => `${i.slot}|${i.fingerprint}` === c)).filter((i): i is NonNullable<typeof i> => !!i), q = x.alchemy;
  const matches = x.alchemyMatches(selected), errors = ['', 'Vật phẩm không hợp lệ.', '', 'Chức năng đang tắt.', 'Không hỗ trợ đồ thần.', 'Hai vật phẩm phải cùng loại.', 'Không đủ dòng Excellent.', 'Loại vật phẩm không được hỗ trợ.', 'Đã đạt số dòng Excellent tối đa.', 'Hãy tháo trang bị trước.', 'Cấp vật phẩm chưa phù hợp.', 'Hai vật phẩm phải cùng mã.'];
  return <>{['Vật phẩm nhận thuộc tính', 'Vật phẩm chuyển thuộc tính'].map((name, n) => <label key={name}>{name}<select value={choices[n]} onChange={e => setChoices(choices.map((v, i) => i === n ? e.target.value : v))}><option value="">Chọn ô hành trang</option>{items.map(i => <option key={i.slot} value={`${i.slot}|${i.fingerprint}`}>Ô {i.slot}: {itemLabel(i.type, i.level)}</option>)}</select></label>)}
    <button disabled={x.busy || selected.length !== 2 || selected[0].slot === selected[1].slot} onClick={() => x.checkAlchemy(selected)}>Kiểm tra điều kiện</button>
    {q && matches && (q.result === 2 ? <><p>Tỷ lệ: {q.rate}% | Phí: {format(q.money)} Zen | Excellent tối đa: {q.maxExcellent}</p><p>Chuyển Luck: {q.luck ? 'Có' : 'Không'} | Skill: {q.skill ? 'Có' : 'Không'} | Option: {q.option ? 'Có' : 'Không'}</p><Confirm label="Chuyển thuộc tính" detail={`Chuyển thuộc tính giữa ô ${selected[0]?.slot} và ${selected[1]?.slot} với ${format(q.money)} Zen?`} disabled={!x.alchemyReady || Hero.money < q.money} action={() => x.combineAlchemy(selected)} /></> : <p role="status">{errors[q.result] || 'Chưa xác nhận điều kiện.'}</p>)}
  </>;
});

export const ExtraWindow = observer(() => {
  const party = x.panel === 'party';
  const rank = x.panel === 'ranking';
  const pc=x.panel && x.panel!=='menu' && x.panel!=='party' ? x.panel : null;
  const pane=usePcPane(pc??'ranking');
  const width=pc?pane.width:560, height=pc?pane.height:474;
  const partyHeight = 209 + 24 * Math.min(10, Social.partyMembers.length);
  const chrome = useWindowChrome(party ? 'muss2-party' : pc ? 'muss2-'+pc : 'muss2-extra', { width: party ? 320 : width, height: party ? partyHeight : height, designScale:pc?pane.designScale:1, onClose: () => x.open(null) });
  if (!x.panel) return null;
  const center = party && chrome.anchored;
  return <section ref={chrome.ref} className={'muss2-panel muss2-extra '+(rank?'pc-pane':pc?'pc-pane pc-service':'v56-frame')} data-panel={x.panel} data-centered={center} role="dialog" aria-label={title[x.panel]} style={{ ...chrome.style, ...(pc && {'--rail':pcWindows[pc][2]+'px','--height':height+'px'}),...(center && { transformOrigin: 'center' }),...(!party && chrome.anchored && centeredPane(width,height)) }} onPointerDown={e => { e.stopPropagation(); chrome.onPointerDown(e); }}>{pc?<PcServiceFrame kind={pc}/>:!party && <ServiceFrame />}
    {party && <div className="party-stone" aria-hidden="true"><i /><i /><b /><b /></div>}
    <header className="panel-drag">{party ? 'TỔ ĐỘI   ' + Social.partyMembers.length + '/10' : title[x.panel]}</header><div data-no-drag="true"><button className="panel-close" aria-label="Đóng chức năng" onClick={() => x.open(null)}>×</button>{pc && !rank && <button className="pc-menu" aria-label="Danh sách chức năng" onClick={()=>openExtra('menu')}>Chức năng</button>}<div key={x.panel} className="native-content">
      {rank && <button onClick={() => openExtra('menu')}>Danh sách chức năng</button>}
      {x.panel === 'menu' ? <Menu /> : x.panel === 'advanced' ? <Advanced /> : x.panel === 'expansion' ? <Expansion /> : x.panel === 'bank' ? <Bank /> : x.panel === 'ranking' ? <Ranking /> : x.panel === 'party' ? <Party /> : x.panel === 'online' ? <Online /> : x.panel === 'weekly' ? <Rewards weekly /> : x.panel === 'benefits' ? <Rewards /> : x.panel === 'gacha' ? <Gacha /> : x.panel === 'swap' ? <ItemService kind="swap" /> : x.panel === 'refine' ? <ItemService kind="refine" /> : x.panel === 'account' ? <Account start={x.openLockTab ? 3 : 0} /> : x.panel === 'donate' ? <Donate /> : x.panel === 'loa' ? <Loa /> : x.panel === 'mix' ? <Hanzo /> : x.panel === 'events' ? <Events /> : x.panel === 'npc' ? <NpcMenu /> : x.panel === 'grade' ? <Grade /> : x.panel === 'guild' ? <GuildUpgrade /> : x.panel === 'alchemy' ? <Alchemy /> : x.panel === 'buff' ? <><p>Buff VIP tại NPC: điều kiện, thời hạn và phí do máy chủ hiện tại quyết định. Kiểm tra cấu hình sự kiện trước khi mua.</p><Confirm label="Mua Buff VIP" detail="Mua Buff VIP theo phí và điều kiện máy chủ?" disabled={x.busy} action={() => x.buyBuff()} /></> : null}
      {party && <button onClick={() => openExtra('menu')}>Danh sách chức năng</button>}
      {x.message && <p className="pc-feedback" role="status">{x.message}</p>}
    </div></div>
  </section>;
});
export const MenuEntry = observer(() => <button className="extra-menu-entry" onClick={() => openExtra(x.panel === 'menu' ? null : 'menu')}>Chức năng</button>);

export const ExtraHud = observer(() => {
  useEventBus('keyPressed', key => { if (key === 'F4' && x.online) openExtra(x.panel === 'donate' ? null : 'donate'); });
  return <><NativeShopWindow/>{x.recallActive && <button className="extra-recall-entry" onClick={() => openExtra('party')}>Lời mời triệu hồi từ {x.recall?.inviter}</button>}
    <div className="extra-war-hud">{x.warBoards.filter(b => b.map === Ecs.world?.mapIndex && b.state > 0 && Hero.currentHP > 0).map(b => <article key={b.kind}><strong>{webCatalog.eventNames[b.kind === 'tm' ? 4 : 3] || b.kind}</strong><p>{['Đã đóng', 'Chuẩn bị', 'Chờ bắt đầu', 'Đang thi đấu', 'Kết thúc'][b.state]} | {duration(b.time)}</p>{b.kind === 'tm' && x.warRanks.get('tm') && <p>Thiên Thần: {x.warRanks.get('tm')?.blue} | Ác Quỷ: {x.warRanks.get('tm')?.red}</p>}<button onClick={() => { f.open(null); x.openEvents(2); }}>Xếp hạng trận</button></article>)}</div>
    {x.panel && <ExtraWindow />}</>;
});
