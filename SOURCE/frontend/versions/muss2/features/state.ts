import { makeAutoObservable } from 'mobx';
import { customRequest, resetQuery, starRequest, type CustomReply, type ResetQuote, type StarSnapshot } from './wire';

export const VIP_PLANS = [
  { id: 0, name: 'VIP Tuần', days: 7, price: 150000 },
  { id: 1, name: 'VIP Tháng', days: 30, price: 500000 },
] as const;
export const JEWELS = ['Ngọc Ước Nguyện', 'Ngọc Tâm Linh', 'Ngọc Sinh Mệnh', 'Ngọc Sáng Tạo'];
export type Panel = 'star' | 'vip' | 'reset' | 'calendar' | null;
type Pending = { serial: number; action: number; at: number };

export class NativeFeatures {
  character = '';
  online = false;
  private connection: unknown;
  panel: Panel = null;
  compact = false;
  star: StarSnapshot | null = null;
  starAt = -Infinity;
  starPending: Pending | null = null;
  starNeedsSync = false;
  private serial = 0;
  resetVip = false;
  resetQuotes: (ResetQuote & { at: number } | null)[] = [null, null];
  resetPending: { active: boolean; vip: boolean; at: number } | null = null;
  resetUnknown = false;
  private resetAsked = -Infinity;
  accountLevel: number | null = null;
  vipPending: { id: number; at: number } | null = null;
  vipUnknown = false;
  message = '';
  private clock = 0;

  constructor(private readonly send: (packet: DataView) => boolean, private readonly now: () => number = () => performance.now(), private readonly blocked: () => boolean = () => false) {
    makeAutoObservable<NativeFeatures, 'connection'>(this, { connection: false }, { autoBind: true });
  }

  context(character: string, online: boolean, connection: unknown) {
    if (this.character === character && this.online === online && this.connection === connection) return;
    this.character = character; this.online = online; this.connection = connection;
    this.star = null; this.starAt = -Infinity; this.starPending = null; this.serial = 0; this.starNeedsSync = false;
    this.resetQuotes = [null, null]; this.resetPending = null; this.resetUnknown = false; this.resetAsked = -Infinity;
    this.accountLevel = null; this.vipPending = null; this.vipUnknown = false; this.message = ''; this.panel = null;
  }

  open(panel: Panel) { this.panel = panel; if (panel === 'reset') this.queryReset(); }
  get starReady() { return this.online && !!this.star && !this.starNeedsSync && this.now() - this.starAt < 30000 && this.clock >= 0; }
  get resetQuote() { return this.resetQuotes[this.resetVip ? 1 : 0]; }
  get resetReady() { return this.online && !!this.resetQuote && this.now() - this.resetQuote.at < 6500 && this.clock >= 0; }
  get resetActive() { return !!(this.resetQuote?.normalAuto || this.resetQuote?.vipAuto); }

  receiveStar(p: StarSnapshot) {
    if (!this.online || p.character !== this.character) return false;
    if (p.session !== this.star?.session) {
      if (p.serial) return false;
      this.serial = 0; this.starPending = null;
    } else if (p.serial && p.serial !== this.starPending?.serial) return false;
    if (p.serial) this.starPending = null;
    this.star = p; this.starAt = this.now(); this.starNeedsSync = false;
    if (this.panel === 'star') this.message = ['', '', 'Hành trang đã thay đổi.', 'Không đủ nguyên liệu hoặc điểm.',
      'Đã đạt tối đa.', 'Yêu cầu không hợp lệ.', 'Thao tác chưa khả dụng.', 'Đang chờ xác nhận.',
      'Máy chủ đang đồng bộ dữ liệu.', 'Máy chủ chưa xác nhận hoàn tất.'][p.result] ?? '';
    return true;
  }

  private starAction(action: number, jewel = 0, quantity = 0) {
    if (!this.online || !this.star || this.starPending || this.serial >= 0xffffffff || (action && (!this.starReady || this.blocked()))) return false;
    const serial = this.serial + 1;
    const packet = starRequest(action, jewel, quantity, this.star.session, serial);
    if (!this.send(packet)) return false;
    this.serial = serial; this.starPending = { serial, action, at: this.now() };
    return true;
  }

  deposit(jewel: number, quantity: number) {
    if (!Number.isInteger(jewel) || jewel < 0 || jewel > 3 || !Number.isInteger(quantity) || quantity < 1
        || !this.star || quantity > this.star.jewels[jewel] || this.star.rank === 20) return false;
    return this.starAction(1, jewel, quantity);
  }
  upgrade() { return !!this.star && this.star.rank < 20 && this.star.points >= 1000 && this.starAction(2); }

  selectReset(vip: boolean) { this.resetVip = vip; this.queryReset(); }
  queryReset() {
    if (!this.online) return false;
    if (!this.send(resetQuery(this.resetVip))) return false;
    this.resetAsked = this.now(); return true;
  }
  receiveReset(p: ResetQuote) {
    if (!this.online) return false;
    this.resetQuotes[p.vip ? 1 : 0] = { ...p, at: this.now() };
    const active = p.normalAuto || p.vipAuto;
    if (this.resetPending && active === this.resetPending.active && (!active || p.vipAuto === this.resetPending.vip)) {
      this.resetPending = null; this.resetUnknown = false;
    }
    return true;
  }
  resetToggle(stat: number) {
    if (!this.resetReady || this.resetPending || this.resetUnknown || this.blocked() || !Number.isInteger(stat) || stat < -1 || stat > 3) return false;
    const active = this.resetActive, vip = active ? !!this.resetQuote?.vipAuto : this.resetVip;
    if (!this.send(customRequest(3, 0, vip ? 1 : 0, stat >>> 0, stat < 0 ? '' : ['Sức mạnh', 'Nhanh nhẹn', 'Thể lực', 'Năng lượng'][stat]))) return false;
    this.resetPending = { active: !active, vip, at: this.now() }; return true;
  }

  buyVip(id: number) {
    if (!this.online || this.accountLevel === null || this.vipPending || this.vipUnknown || this.blocked() || !VIP_PLANS.some(plan => plan.id === id)) return false;
    if (!this.send(customRequest(16, 0, id))) return false;
    this.vipPending = { id, at: this.now() }; return true;
  }
  receiveCustom(p: CustomReply) {
    if (!this.online) return;
    if (p.code === 16 && p.sub === 0 && p.value >= 0 && p.value <= 3) {
      this.accountLevel = p.value; this.vipPending = null; this.vipUnknown = false;
    }
    if (p.code === 4) this.message = p.text;
  }

  tick() {
    const now = this.now(); this.clock++;
    if (this.starPending && now - this.starPending.at > 10000) {
      this.starPending = null; this.starNeedsSync = true; this.message = 'Chưa có xác nhận. Đang lấy lại dữ liệu từ máy chủ.';
    }
    if (this.resetPending && now - this.resetPending.at > 10000) {
      this.resetPending = null; this.resetUnknown = true;
    }
    if (this.vipPending && now - this.vipPending.at > 10000) {
      this.vipPending = null; this.vipUnknown = true;
    }
    if ((this.panel === 'star' || this.panel === 'vip') && this.star && !this.starPending && now - this.starAt > 3000) this.starAction(0);
    if (this.panel === 'reset' && now - this.resetAsked > 2500) this.queryReset();
  }
}
