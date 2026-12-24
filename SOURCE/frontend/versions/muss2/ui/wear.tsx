import './wear.less';
import { observer } from 'mobx-react-lite';
import { GameOptions } from '@/controllers/settings';
import { cornerPanelSpan } from '@versions/shared/ui/hud/minimap/corner';
import { BaseClass } from '@/core/types';
import { MuSpriteFrame } from '@/controllers/interface/components/mu_sprite';
import { MuWindows } from '@/controllers/interface/windowManager';
import { Economy } from '@/modules/economy/economy';
import { Hero } from '@/modules/hero';
import { getBaseClass } from '@/modules/hero/characterStats';
import { itemBaseName } from '@versions/shared/items/itemsDatabase';
import { ammunition, wearWarnings } from '../features/wear';

export const WearHud = observer(() => {
  const items = Hero.items;
  const icons = Economy.tradeOpen ? [] : wearWarnings(items);
  const ammo = getBaseClass(Hero.charClass) === BaseClass.Elf ? ammunition(items) : null;
  if (!icons.length && !ammo) return null;
  const offset = ['inventory','character_info'].reduce((width, id) =>
    width + (MuWindows.isOpen(id) ? 190 * MuWindows.scaleOf(id) : 0), 0);
  const scale = MuWindows.scaleOf('bottom-bar');
  const edge = GameOptions.minimapCorner && !MuWindows.isOpen('minimap') && offset < cornerPanelSpan()
    ? cornerPanelSpan() + 6 + 22 * MuWindows.hudScale : 0;
  const top = Math.max(140, edge / scale + (ammo ? 17 : 0));
  return <div className="pc-wear-hud" style={{ right: offset, transform: 'scale(' + scale + ')' }}>
    {ammo && <span className="pc-ammo" style={{top:edge / scale + 2}}>{ammo.bow ? 'Tên' : 'Tên nỏ'} {ammo.count} ({ammo.reserve})</span>}
    {icons.map(({ sprite, parts }, i) =>
      <MuSpriteFrame key={sprite} file={'newui_durable_' + sprite + '.OZT'} width={23} height={23}
        style={{ position:'absolute', top:top + 25 * (i % 2), right:2 + 25 * Math.floor(i / 2) }}>
        {parts.map(({ slot, item, color, current, max }) => {
          const label = (itemBaseName(item.group, item.num) || 'Trang bị') + ' (' + current + '/' + max + ')';
          return <span key={slot} className="pc-wear-part" data-slot={slot} aria-label={label}
            style={{ left:slot === 11 ? '50%' : 0, width:slot >= 10 ? '50%' : '100%', color }}>
            <span>{label}</span>
          </span>;
        })}
      </MuSpriteFrame>)}
  </div>;
});
