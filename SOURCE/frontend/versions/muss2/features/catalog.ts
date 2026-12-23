import { observable, runInAction } from 'mobx';
import { parseGradeCatalog, type GradeCatalog } from './grade';

export type GachaCatalog = { id: number; name: string; allowBuy: boolean; prices: number[]; items: { index: number; level: number; hidden: boolean; benefit: number; turns: number; wc: number; points: number; texts: number[] }[]; bonuses: number[][] };
export type DonationConfig = { bank: string; number: string; accountName: string; prefix: string; minimum: number };
export const webCatalog = observable({ gacha: [] as GachaCatalog[], grade: null as GradeCatalog | null, eventNames: {} as Record<number, string>, donation: null as DonationConfig | null, error: '' });
export function parseEventNames(text: string): Record<number, string> {
  if (text.length > 65536) throw new Error('Event names too large');
  const names: Record<number, string> = {};
  for (const line of text.replace(/\/\/[^\r\n]*/g, '').split(/\r?\n/)) {
    const row = line.trim(); if (!row || row === 'end') continue;
    const match = /^(\d+)\s+"([^"\r\n]{1,100})"\s*$/.exec(row);
    if (!match || +match[1] > 127 || names[+match[1]]) throw new Error('Invalid event name');
    names[+match[1]] = match[2].normalize('NFC');
  }
  return names;
}

/** CMemScript sections in the unchanged official Data/Local/Gacha.txt. */
export function parseGachaCatalog(text: string): GachaCatalog[] {
  if (text.length > 1048576) throw new Error('Gacha catalog too large');
  const tokens = text.replace(/\/\/[^\r\n]*/g, '').match(/"[^"\r\n]*"|[^\s]+/g) ?? [];
  let at = 0;
  const take = () => { if (at >= tokens.length) throw new Error('Truncated gacha catalog'); return tokens[at++]; };
  const number = (min = 0, max = 2147483647) => { const t = take(), n = Number(t); if (!/^-?\d+$/.test(t) || !Number.isInteger(n) || n < min || n > max) throw new Error('Invalid gacha number'); return n; };
  const string = () => { const t = take(); if (!t.startsWith('"') || !t.endsWith('"')) throw new Error('Invalid gacha string'); return t.slice(1, -1); };
  const rows: GachaCatalog[] = [];
  const group = (id: number) => {
    let row = rows.find(r => r.id === id);
    if (!row) { if (rows.length >= 8) throw new Error('Too many gacha groups'); row = { id, name: `Gacha ${id}`, allowBuy: false, prices: [0, 0, 0], items: [], bonuses: [] }; rows.push(row); }
    return row;
  };
  while (at < tokens.length) {
    const section = number(0, 3);
    while (tokens[at] !== 'end') {
      const id = number();
      if (section === 0) { const row = group(id); row.allowBuy = !!number(0, 1); row.prices = [number(), number(), number()]; }
      else if (section === 1) {
        const row = group(id); row.name = string(); const index = number(-1, 8191), level = number(0, 15), hidden = !!number(0, 1);
        const benefit = number(), turns = number(), wc = number(), points = number(), refs = string();
        const texts = refs ? refs.split(',').map(t => { if (!/^\d+$/.test(t)) throw new Error('Invalid gacha description id'); return Number(t); }) : [];
        if (row.items.length >= 512) throw new Error('Too many gacha prizes'); row.items.push({ index, level, hidden, benefit, turns, wc, points, texts });
      } else if (section === 2) { string(); number(0, 255); }
      else { const row = group(id); row.bonuses.push(Array.from({ length: 12 }, (_, i) => number(i === 2 ? -1 : 0))); }
    }
    take();
  }
  if (!rows.length) throw new Error('Empty gacha catalog'); return rows;
}
export function parseDonationConfig(value: unknown): DonationConfig | null {
  if (!value || typeof value !== 'object') return null;
  const p = value as Record<string, unknown>;
  if (p.enabled !== true || typeof p.bank !== 'string' || !/^[A-Z0-9]{2,20}$/.test(p.bank) || typeof p.number !== 'string' || !/^\d{4,30}$/.test(p.number)
      || typeof p.accountName !== 'string' || !p.accountName || p.accountName.length > 100 || typeof p.prefix !== 'string' || !/^[A-Za-z0-9]{1,20}$/.test(p.prefix)
      || typeof p.minimum !== 'number' || !Number.isInteger(p.minimum) || p.minimum < 50000 || p.minimum > 2147483647) return null;
  return { bank: p.bank, number: p.number, accountName: p.accountName, prefix: p.prefix, minimum: p.minimum };
}
export function donationUrl(config: DonationConfig, amount: number, account: string): string | null {
  if (!Number.isInteger(amount) || amount < config.minimum || amount > 2147483647 || !/^[A-Za-z0-9_]{1,10}$/.test(account)) return null;
  const url = new URL(`https://api.vietqr.io/image/${config.bank}-${config.number}-Mxdot2p.jpg`);
  url.searchParams.set('accountName', config.accountName); url.searchParams.set('amount', String(amount)); url.searchParams.set('addInfo', `${config.prefix} ${account}`); return url.href;
}
export async function loadNativeCatalog(): Promise<void> {
  await Promise.allSettled([
    fetch('./muss2/event_names.txt', { cache: 'no-cache' }).then(async r => { if (!r.ok) return; const names = parseEventNames(await r.text()); runInAction(() => webCatalog.eventNames = names); }).catch(() => {}),
    fetch('./muss2/grade.txt', { cache: 'no-cache' }).then(async r => { if (!r.ok) throw new Error('Missing grade catalog'); const rows = parseGradeCatalog(await r.text()); runInAction(() => webCatalog.grade = rows); }).catch(() => {}),
    fetch('./muss2/gacha.txt', { cache: 'no-cache' }).then(async r => { if (!r.ok) throw new Error('Không tải được danh mục gacha.'); const rows = parseGachaCatalog(await r.text()); runInAction(() => webCatalog.gacha = rows); })
      .catch(() => runInAction(() => webCatalog.error = 'Chưa tải được cấu hình gacha.')),
    fetch('./muss2/features.json', { cache: 'no-cache' }).then(async r => { if (!r.ok) return; const data = await r.json(); runInAction(() => webCatalog.donation = parseDonationConfig(data.donation)); }).catch(() => {}),
  ]);
}
