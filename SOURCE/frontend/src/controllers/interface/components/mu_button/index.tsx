import { observer } from 'mobx-react-lite';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { MuSpriteFrame } from '../mu_sprite';
import { uiClick } from '@/controllers/sound/sfx';

export type MuButtonFrames = {
  up: number;
  active?: number;
  down?: number;
  check?: number;
};

type MuButtonProps = {
  file: string;
  width: number;
  height: number;
  frames: MuButtonFrames;
  label?: string;
  color?: string;
  activeColor?: string;
  checked?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  style?: CSSProperties;
  labelStyle?: CSSProperties;
  children?: React.ReactNode;
};

// Size the text inside the button's own unscaled content box. A transformed HUD
// then scales the button and its fitted text together. Recheck on font changes.
export const FittedCaption = observer(({ text }: { text: string }) => {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const caption = ref.current;
    const box = caption?.parentElement;
    if (!caption || !box || typeof ResizeObserver === 'undefined') return;
    const fit = () => {
      if (!box.isConnected || !box.clientWidth || !box.clientHeight) return;
      const style = getComputedStyle(box);
      const width = Math.max(1,box.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-8);
      const height = Math.max(1,box.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-6);
      const rect = box.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const maxW = width*rect.width/box.clientWidth;
      const maxH = height*rect.height/box.clientHeight;
      const range=document.createRange();
      range.selectNodeContents(caption);
      caption.style.width=width+'px';
      caption.style.transform='';
      let size=parseFloat(style.fontSize);
      // Vietnamese diacritics can exceed the line box. Measure actual rendered text
      // rectangles as well as CSS layout, with the same scale on both rectangles.
      for (;;) {
        caption.style.fontSize=size+'px';
        const bounds=range.getBoundingClientRect();
        const h=Math.max(bounds.height,caption.scrollHeight*rect.height/box.clientHeight);
        const scale=Math.min(1,maxW/Math.max(1,bounds.width),maxH/Math.max(1,h));
        if (scale>=1 || size<=6) {
          if (scale<1) caption.style.transform='scale('+scale+')';
          break;
        }
        size=Math.max(6,size-.5);
      }
    };
    fit();
    const resize = new ResizeObserver(fit);
    resize.observe(box);
    document.fonts?.addEventListener('loadingdone',fit);
    return () => { resize.disconnect(); document.fonts?.removeEventListener('loadingdone',fit); };
  },[text]);
  return <span ref={ref} data-fit-label="" style={{display:'block',flex:'none',textAlign:'center',whiteSpace:'normal',
    overflowWrap:'break-word',textWrap:'balance',lineHeight:1.12,pointerEvents:'none'}}>{text}</span>;
});

export const MuButton = ({
  file,
  width,
  height,
  frames,
  label,
  color = '#e2e2e2',
  activeColor = '#ffffff',
  checked = false,
  disabled = false,
  onClick,
  style,
  labelStyle,
  children,
}: MuButtonProps) => {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);

  let frame = frames.up;

  if (checked && frames.check !== undefined) frame = frames.check;
  if (!disabled && hovered && frames.active !== undefined) frame = frames.active;
  if (!disabled && pressed && frames.down !== undefined) frame = frames.down;

  return (
    <MuSpriteFrame
      file={file}
      y={frame * height}
      width={width}
      height={height}
      // A button is never a drag handle. Without this the window's own
      // pointerdown starts a drag and captures the pointer, and the click
      // lands on the window root instead of here - the button looks alive and
      // does nothing. Every caller used to wrap itself in a `data-no-drag`
      // div to avoid that; the ones that forgot were simply broken.
      noDrag
      style={{
        position: 'relative',
        pointerEvents: 'auto',
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        ...(label && /(?:^|\/)newui_btn_empty(?:_small)?\.ozt$/i.test(file)
          ? {backgroundSize: width+'px '+(3*height)+'px'} : {}),
        ...style,
      }}
      onClick={disabled ? undefined : uiClick(onClick)}
    >
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => {
          setHovered(false);
          setPressed(false);
        }}
        onMouseDown={() => setPressed(true)}
        onMouseUp={() => setPressed(false)}
        style={{
          position: 'absolute',
          inset: label && !children && /newui_btn_empty(?:_small)?\.ozt$/i.test(file) ? '0 0 3px' : 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: pressed && !disabled ? 2 : 0,
          color: hovered && !disabled ? activeColor : color,
          ...labelStyle,
          ...(label && !children ? { overflow:'hidden',boxSizing:'border-box' } : {}),
        }}
      >
        {label && !children ? <FittedCaption text={label} /> : label}
        {children}
      </div>
    </MuSpriteFrame>
  );
};
