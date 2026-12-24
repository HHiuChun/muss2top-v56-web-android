import { observer } from 'mobx-react-lite';

// Original single-colour glyphs, with a common 24-unit view box for the two button sizes.
const strokes = {
  up: 'M5 15l7-7 7 7', down: 'M5 9l7 7 7-7',
  right: 'M5 6l6 6-6 6m9-12 6 6-6 6', left: 'M19 6l-6 6 6 6M10 6l-6 6 6 6',
  shop: 'M2 4h3l3 12h11l3-9H6m6 0 1 9m5-9-1 9M9 20h1m7 0h1',
  menu: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  settings: 'M10 2h4l.7 3 2 .9 2.8-1.1 2 3.5-2.2 2v3.4l2.2 2-2 3.5-2.8-1.1-2 .9-.7 3h-4l-.7-3-2-.9-2.8 1.1-2-3.5 2.2-2v-3.4l-2.2-2 2-3.5 2.8 1.1 2-.9zM12 8.5a3.5 3.5 0 1 0 .01 0',
  move: 'M12 2l9 19-9-5-9 5zM12 16v-6',
  gift: 'M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8C3 8 3 2 7 2c3 0 5 6 5 6s2-6 5-6c4 0 4 6-5 6z',
  mail: 'M2 5h20v14H2zM2 5l10 9L22 5M3 18l6-6m6 0 6 6',
  rank: 'M7 3h10v5c0 9-10 9-10 0zM7 5H2c0 5 2 7 6 7m9-7h5q0 7-6 7m-4 3v5m-5 1h10',
  reset: 'M4 5v6h6M4 11a8.5 8.5 0 1 1 1 6M12 8v5l3 2',
  bank: 'M2 9l10-6 10 6zM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
  bag: 'M4 9q0-4 5-4h6q5 0 5 4v11q0 1-2 1H6q-2 0-2-1zM9 5V2h6v3M7 19v-6h10v6M9 9h6',
  hero: 'M4 12a8 8 0 1 1 16 0l-1 7-5 3v-9l6-3M4 10l6 3v9l-5-3zM12 2v7',
  guild: 'M12 2l9 4c0 8-2 12-9 16C5 18 3 14 3 6zM12 7l4 4-4 6-4-6z',
  calendar: 'M3 5h18v16H3zM3 10h18M8 2v5m8-5v5M8 15l3 3 5-5',
  party: 'M9 3a4 4 0 1 0 .01 0M2 21v-2a7 6 0 0 1 14 0v2M19 7v8m-4-4h8',
  quest: 'M6 5q0-3 3-3h9q3 0 3 4h-4v12q0 4-3 4H5q-3 0-3-5h11q0 5 2 5M6 5v12m4-10h3m-3 5h3',
  friends: 'M9 3a4 4 0 1 0 .01 0M2 21v-2a7 6 0 0 1 14 0v2M16 3q7 4 0 8m2 3q4 1 4 7',
};
export type SymbolName = keyof typeof strokes;
export const QuickIcon = observer(({name}: {name: SymbolName}) => {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={strokes[name]} />
  </svg>;
});
