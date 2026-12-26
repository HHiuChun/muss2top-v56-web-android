import { observer } from 'mobx-react-lite';

const iron = 'url(#mu-iron)';
const silver = 'url(#mu-silver)';
const inlay = 'url(#mu-inlay)';
const onyx = 'url(#mu-onyx)';
const seal = <circle cx="12" cy="13" r="3" fill={onyx} stroke="#494647"/>;
const helm = <g fill={iron}>
  <path d="M3 10Q3 3 12 2Q21 3 21 10L20 18 15 22V14L20 10 14 12 12 19 10 12 4 10 9 14V22L4 18Z"/>
  <path d="M12 1 14 4 12 17 10 4Z" fill={silver}/><path d="M4 9 10 10 8 5Z" fill="#f9f8f5"/>
</g>;
const bag = <g>
  <path d="M9 8 7 3 10 4 14 2 17 4 15 8Q24 15 20 20Q16 23 5 21Q0 17 9 8Z" fill={silver}/>
  <path d="M8 8 16 7 17 9 7 10Z" fill="#393637"/><path d="M10 10Q1 20 10 20Q5 18 10 10M13 9L16 19 19 18Z" fill="#494647"/>
  <path d="M11 11 13 10 12 16 10 18Z" fill="#f9f8f5"/>
</g>;
const chevron = <g><path d="M2 6 12 12 22 6 12 19Z" fill={iron}/><path d="M2 6 12 12 12 15Z" fill="#f9f8f5"/></g>;
const rank = <g fill={silver}>
  <path d="M3 7 8 11 12 3 16 11 21 7 19 18H5Z"/>
  <path d="M4 18H20V21H4Z"/><path d="M5 11 7 13 17 13 19 11 18 16H6Z" fill="#494647"/>
  <circle cx="2.5" cy="6" r="1.8"/><circle cx="21.5" cy="6" r="1.8"/><circle cx="12" cy="3" r="2"/>
  {seal}
</g>;
const icons = {
  up: <g transform="rotate(180 12 12)">{chevron}</g>, down: chevron,
  right: <g transform="rotate(-90 12 12) translate(0 -4)">{chevron}<g transform="translate(0 8)">{chevron}</g></g>,
  left: <g transform="rotate(90 12 12) translate(0 -4)">{chevron}<g transform="translate(0 8)">{chevron}</g></g>,
  heading: <g>
    <path d="M12 1 22 21 12 16 2 21Z" fill={iron} stroke="#151414"/>
    <path d="M12 2 12 15 3 20Z" fill={inlay}/><path d="M12 2 12 15 21 20Z" fill="#7a7674"/>
    <path d="M12 2 4 19 9 12Z" fill="#f9f8f5"/>
  </g>,
  sword: <g transform="rotate(44 12 12)">
    <path d="M12 0 15 5 14 15H10L9 5Z" fill={iron} stroke="#151414" strokeWidth=".6"/>
    <path d="M12 0 12 15H10L9 5Z" fill="#f9f8f5"/><path d="M12 4 13 6 12 14Z" fill="#494647"/>
    <path d="M14.7 5 13.8 14 13.4 12Z" fill="#f9f8f5"/>
    <path d="M10.8 16H13.2V22H10.8Z" fill="#494647"/>
    <path d="M5 12 10 14 12 13 14 14 19 12 18 15 14 16 12 18 10 16 6 15ZM10 18 14 17 14 18 10 19ZM10 20 14 19 14 20 10 21Z" fill={silver}/>
    <path d="M12 14 13.4 15.5 12 17 10.6 15.5Z" fill={onyx}/><circle cx="12" cy="22" r="1.6" fill={silver}/>
  </g>,
  target: <g>
    <circle cx="12" cy="12" r="8" fill="none" stroke={iron} strokeWidth="2.5"/>
    <path d="M12 0 14 4 12 9 10 4ZM12 24 14 20 12 15 10 20ZM0 12 4 10 9 12 4 14ZM24 12 20 10 15 12 20 14Z" fill={silver}/>
    <circle cx="12" cy="12" r="2.4" fill={onyx}/>
  </g>,
  pad: <g fill={iron}>
    <path d="M8 8V5L12 1 16 5V8ZM8 16V19L12 23 16 19V16ZM8 8H5L1 12 5 16H8ZM16 8H19L23 12 19 16H16Z"/>
    <path d="M12 8 16 12 12 16 8 12Z" fill={silver}/>
  </g>,
  plus: <path d="M9 4 12 2 15 4 14 10 20 9 22 12 20 15 14 14 15 20 12 22 9 20 10 14 4 15 2 12 4 9 10 10Z" fill={iron}/>,
  play: <g><path d="M5 2 21 12 5 22Z" fill={silver}/><path d="M6 4 18 12 6 18Z" fill="#b8b5b1"/><path d="M6 12H18L6 18Z" fill="#7a7674"/></g>,
  stop: <g><path d="M3 3H21V21H3Z" fill={silver}/><path d="M5 5H19V19H5Z" fill={onyx}/><path d="M6 6H16L6 9Z" fill="#d9d6d1"/></g>,
  loot: <g>{bag}<ellipse cx="17" cy="19" rx="6" ry="2.7" fill={silver} stroke="#494647"/><ellipse cx="17" cy="17" rx="6" ry="2.3" fill="#d9d6d1" stroke="#7a7674"/><path d="M19 0 20 4 24 5 20 6 19 10 18 6 14 5 18 4Z" fill="#f9f8f5"/></g>,
  shop: <g>
    <path d="M2 10H22L21 21H3Z" fill="#5f5c5b"/><path d="M5 10H19V18H5Z" fill="#151414"/>
    <path d="M4 3H20L23 9Q22 13 18 10Q15 13 12 10Q9 13 6 10Q2 13 1 9Z" fill={inlay}/>
    <path d="M7 3H10L9 10Q8 12 6 10ZM14 3H17L19 10Q16 12 15 10Z" fill={onyx}/>
    <path d="M2 17H22V20H2ZM5 14H9V17H5ZM13 12H17V17H13Z" fill={silver}/>
  </g>,
  menu: <g fill={silver}>
    <path d="M12 1 17 6 12 11 7 6ZM12 13 17 18 12 23 7 18ZM1 12 6 7 11 12 6 17ZM13 12 18 7 23 12 18 17Z"/>
    <path d="M12 4 14 6 12 8 10 6ZM12 16 14 18 12 20 10 18ZM4 12 6 10 8 12 6 14ZM16 12 18 10 20 12 18 14Z" fill="#393637"/>
  </g>,
  settings: <g fill={iron}>
    <path fillRule="evenodd" d="M10 1H14L15 4 17 5 20 4 22 8 20 10V14L22 16 20 20 17 19 15 20 14 23H10L9 20 7 19 4 20 2 16 4 14V10L2 8 4 4 7 5 9 4ZM12 8A4 4 0 1 0 12 16A4 4 0 1 0 12 8Z"/>
    <circle cx="12" cy="12" r="5.5" stroke={silver} strokeWidth="2" fill="none"/>
  </g>,
  move: <g>
    <circle cx="12" cy="12" r="9.5" fill="#242223" stroke={silver} strokeWidth="2"/>
    <path d="M8 8 16 8 16 16 8 16Z" fill={iron} transform="rotate(45 12 12)"/>
    <path d="M2 22 9 9 22 2 15 15Z" fill="#f9f8f5"/><path d="M9 9 22 2 15 15Z" fill={onyx}/><path d="M2 22 12 12 15 15Z" fill="#7a7674"/>
  </g>,
  gift: <g>
    <path d="M3 9H21V22H3Z" fill={onyx}/><path d="M1 7H23V12H1Z" fill="#7a7674" stroke="#242223"/>
    <path d="M2 8H22V10H2ZM10 7H14V22H10ZM3 20H21V22H3Z" fill={silver}/>
    <path d="M12 8C-3 7 6-5 12 8C18-5 27 7 12 8Z" fill="none" stroke={silver} strokeWidth="2.4"/>
  </g>,
  mail: <g>
    <path d="M1 5H23V20H1Z" fill={inlay} stroke="#7a7674"/><path d="M1 6 12 15 23 6M1 20 9 13M23 20 15 13" stroke="#5f5c5b" fill="none"/>{seal}
  </g>,
  rank, hero: helm,

  bank: <g fill={silver}>
    <path d="M2 18H22V22H2ZM3 13H10V17H3ZM4 8H11V12H4ZM3 3H10V7H3Z"/>
    <ellipse cx="17" cy="12" rx="5.5" ry="7" stroke="#494647"/>
    <path d="M17 7 20 12 17 17 14 12Z" fill="#5f5c5b"/>
  </g>,
  bag: <g>
    <path d="M8 6V3H16V6" fill="none" stroke={silver} strokeWidth="2"/>
    <path d="M3 5H21L22 21H2Z" fill="#5f5c5b" stroke="#979390"/>
    <path d="M2 6H22L20 12 12 15 4 12Z" fill={silver} stroke="#242223"/>
    <path d="M7 6V21M17 6V21" stroke="#393637" strokeWidth="2"/>{seal}
  </g>,
  guild: <g>
    <path d="M12 2 22 5Q22 18 12 23Q2 18 2 5Z" fill={iron}/>
    <path d="M12 4 20 6Q19 17 12 20Q5 17 4 6Z" fill={onyx}/>
    <path d="M12 4 12 20Q5 17 4 6Z" fill="#494647"/>
    <path d="M12 6 14 10 18 9 15 13 13 13 12 18 11 13 9 13 6 9 10 10Z" fill={silver}/>
  </g>,
  calendar: <g>
    <path d="M3 4H21V21H3Z" fill={inlay}/><path d="M2 3H22V9H2Z" fill={onyx}/>
    <path d="M7 1V6M17 1V6" stroke={iron} strokeWidth="3"/>
    <path d="M7 12H17M7 16H14" stroke="#494647" strokeWidth="1.8" strokeDasharray="2 2"/>
  </g>,
  quest: <g transform="rotate(12 12 12)">
    <path d="M5 2H18Q22 3 21 6H18V20L16 22H5Q1 22 1 18H4Z" fill={inlay}/>
    <path d="M17 2Q14 2 16 6H21M2 18H13Q13 22 16 22M7 7H13M7 10H14M7 13H11" fill="none" stroke="#5f5c5b"/>
    <path d="M14 14H18L20 22 16 20 14 22Z" fill="#494647"/>
    <circle cx="16" cy="14" r="3" fill={onyx}/>
  </g>,
  reset: <g>
    <path d="M3 10A9 9 0 1 1 4 17" stroke={silver} strokeWidth="3" fill="none"/>
    <path d="M0 4 9 11 1 13Z" fill={silver}/>
    <path d="M11 5 15 10 19 12 14 14 12 20 10 14 5 12 10 10Z" fill={iron}/>
  </g>,
  party: <g>
    <g transform="translate(7) scale(.8)">{helm}</g>
    <g transform="translate(0 5) scale(.84)" stroke="#151414" strokeWidth=".7">{helm}</g>
  </g>,
  friends: <g>
    <path d="M1 4 7 12 5 18 12 22 19 18 17 12 23 4 21 15 12 22 3 15Z" fill={silver}/>
    <path d="M12 8C13 0 26 4 12 16C-2 4 11 0 12 8Z" fill={onyx} stroke="#b8b5b1"/>
  </g>,
};

export type SymbolName = keyof typeof icons;
export const QuickIcon = observer(({name}: {name: SymbolName}) => {
  return <svg aria-hidden="true" pointerEvents="none" className="touch-icon" viewBox="0 0 24 24" width="22" height="22">
    {icons[name]}
  </svg>;
});
