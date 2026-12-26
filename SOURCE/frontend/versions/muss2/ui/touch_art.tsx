import { observer } from 'mobx-react-lite';

// One definition per mobile HUD. The moving thumb only translates a static face.
export type Frame = 'rim' | 'blade' | 'dial' | 'boss';
const quarters = [0,90,180,270];
const compass = [0,45,90,135,180,225,270,315];

export const TouchMetals = observer(() => {
  return <svg aria-hidden="true" pointerEvents="none" width="0" height="0" style={{position:'absolute'}}>
    <defs>
      <linearGradient id="mu-iron" x1=".12" y1="0" x2=".87" y2="1">
        <stop stopColor="#353336"/><stop offset=".1" stopColor="#ebe8e5"/>
        <stop offset=".155" stopColor="#fffefd"/><stop offset=".24" stopColor="#999596"/>
        <stop offset=".36" stopColor="#524f50"/><stop offset=".48" stopColor="#dcd8d4"/>
        <stop offset=".53" stopColor="#f7f5f2"/><stop offset=".63" stopColor="#898683"/>
        <stop offset=".76" stopColor="#323031"/><stop offset=".91" stopColor="#c8c4c0"/>
        <stop offset="1" stopColor="#494647"/>
      </linearGradient>
      <linearGradient id="mu-silver" x2=".28" y2="1">
        <stop stopColor="#696468"/><stop offset=".19" stopColor="#fffefd"/>
        <stop offset=".34" stopColor="#bdbab8"/><stop offset=".55" stopColor="#777370"/>
        <stop offset=".74" stopColor="#d0ccca"/><stop offset=".88" stopColor="#f4f1ea"/>
        <stop offset="1" stopColor="#686465"/>
      </linearGradient>
      <linearGradient id="mu-inlay" x2=".85" y2=".54">
        <stop stopColor="#988f8a"/><stop offset=".38" stopColor="#fffefa"/>
        <stop offset=".64" stopColor="#e3e0dc"/><stop offset="1" stopColor="#a29e9a"/>
      </linearGradient>
      <radialGradient id="mu-onyx" cx=".34" cy=".24" r=".77">
        <stop stopColor="#ffffff"/><stop offset=".14" stopColor="#fdf9f4"/>
        <stop offset=".23" stopColor="#afa9a5"/><stop offset=".5" stopColor="#656263"/>
        <stop offset=".76" stopColor="#282729"/><stop offset=".9" stopColor="#191819"/>
        <stop offset="1" stopColor="#8c8784"/>
      </radialGradient>
      <g id="mu-stud">
        <circle r="3" fill="#151414"/><circle cy="-.5" r="2.35" fill="url(#mu-silver)"/>
        <path fill="#f9f8f5" d="M-2 0 -1-2 1-2Z"/>
      </g>
      <g id="mu-rim" fill="none">
        <circle cx="50" cy="50" r="46" stroke="#0c0b0b" strokeWidth="8"/>
        <circle cx="50" cy="50" r="46" stroke="url(#mu-iron)" strokeWidth="5.5"/>
        <circle cx="50" cy="50" r="45" stroke="#242223" strokeWidth="2"/>
        <circle cx="50" cy="50" r="42" stroke="url(#mu-silver)" strokeWidth="1.3"/>
        {quarters.map(angle => <g key={angle} transform={'rotate('+angle+' 50 50)'}>
          <path d="M17 17Q25 9 34 7L30 10L32 11L21 14Z" fill="#f9f8f5" opacity=".6"/>
          <path d="M43 3 50 .8 57 3 50 8Z" fill="url(#mu-iron)" stroke="#242223"/>
          <use href="#mu-stud" x="50" y="4"/>
        </g>)}
      </g>
      <g id="mu-scroll" fill="url(#mu-iron)" stroke="#151414" strokeWidth=".9">
        <path d="M50 1Q45 10 31 8C22 7 20 17 26 18C31 19 31 12 27 14C27 10 34 10 33 15C39 15 49 12 50 5Z"/>
        <path d="M43 7Q38 7 34 5Q40 5 44 2L50 1Z"/>
        <path d="M31 9Q38 11 43 8Q35 14 31 9" fill="#f9f8f5" stroke="none"/>
      </g>
      <g id="mu-blade">
        <use href="#mu-rim"/>
        {[0,180].map(angle => <g key={angle} transform={'rotate('+angle+' 50 50)'}>
          <use href="#mu-scroll"/><use href="#mu-scroll" transform="translate(100) scale(-1 1)"/>
          <path d="M50 0 56 5 50 14 44 5Z" fill="url(#mu-silver)" stroke="#151414"/>
          <path d="M50 2 54 5 50 11 46 5Z" fill="url(#mu-onyx)" stroke="#151414"/>
        </g>)}
        {[90,270].map(angle => <path key={angle} transform={'rotate('+angle+' 50 50)'} fill="url(#mu-silver)" stroke="#151414" d="M32 6Q45 2 50 6Q55 2 68 6Q55 6 50 12Q45 6 32 6Z"/>)}
      </g>
      <g id="mu-dial">
        <use href="#mu-rim"/>
        <circle cx="50" cy="50" r="25" stroke="url(#mu-silver)" strokeWidth="1.2" fill="#0c0b0b99"/>
        <circle cx="50" cy="50" r="22" stroke="#7a7674" strokeDasharray="1 2.45" fill="none"/>
        {compass.map(angle => <g key={angle} transform={'rotate('+(angle+22.5)+' 50 50)'}>
          <path d="M50 26 46 11 50 6 54 11Z" fill="#151414" stroke="#0c0b0b"/>
          <path d="M50 26 47 11 50 7Z" fill="url(#mu-iron)"/>
          <path d="M50 26 53 11 50 7Z" fill="#494647"/>
          <use href="#mu-stud" transform="translate(50 11) scale(.74)"/>
          <path d="M43 7Q50 4 57 7" fill="none" stroke="#151414" strokeWidth="1.4"/>
        </g>)}
      </g>
      <g id="mu-boss">
        <use href="#mu-rim"/>
        {compass.map(angle => <g key={angle} transform={'rotate('+angle+' 50 50)'}>
          <path d="M50 6 62 28 50 54 38 28Z" fill="url(#mu-iron)" stroke="#151414" strokeWidth="2"/>
          <path d="M50 9 59 28 50 47Z" fill="#393637"/>
          <path d="M50 9 42 28 50 22Z" fill="#f9f8f5"/>
        </g>)}
        <circle cx="50" cy="50" r="21" fill="url(#mu-silver)" stroke="#151414" strokeWidth="3"/>
        <circle cx="50" cy="50" r="16.2" fill="url(#mu-onyx)" stroke="#242223" strokeWidth="3"/>
      </g>
    </defs>
  </svg>;
});

export const TouchFrame = observer(({name}: {name: Frame}) => {
  return <svg aria-hidden="true" pointerEvents="none" viewBox="0 0 100 100" className="touch-rim">
    <use href={'#mu-'+name}/>
  </svg>;
});
