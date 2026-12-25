import './register.less';
import { useEffect, useRef, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useUiViewport } from '@/controllers/interface/components/ui_stage';
import { EventBus } from '@/core/eventBus';
import { MsgBox } from '@/controllers/interface';
import { MuLogo } from '@/controllers/interface/components/mu_logo';
import { MuSpriteFrame, useMuSprite } from '@/controllers/interface/components/mu_sprite';
import { AppState, UIState } from '@/controllers/interface/uiState';
import { MuWindows } from '@/controllers/interface/windowManager';
import { packetSocket } from '@/controllers/net';
import { playUiSound } from '@/controllers/sound/sfx';
import { Session } from '@/modules/session';
import { gameVersion } from '@/version';
import { OptionsFrame } from '../../shared/ui/windows/options/frame';
import { RegistrationRequest, registrationError, registrationPacket } from '../features/registration';

type ButtonProps = { disabled: boolean; open?: () => void; cancel?: () => void };
export const RegisterButton = observer(function RegisterButton({ disabled, open, cancel }: ButtonProps) {
  const sprite = useMuSprite(cancel ? 'message_huy_b_all.OZT' : 'message_RegAcc_b_all.OZT');
  const label = cancel ? 'Hủy' : 'Đăng ký';
  return <button type={open || cancel ? 'button' : 'submit'} disabled={disabled}
    className={'pc-register-button ' + (open ? 'open' : cancel ? 'cancel' : 'create')}
    aria-label={label} title={label}
    style={sprite ? { backgroundImage:'url(' + sprite.url + ')' } : undefined}
    onClick={() => { playUiSound('click'); open?.(); cancel?.(); }}>
    {!sprite && label}
  </button>;
});

type RegisterProps = { socket: WebSocket; close: (id?: string) => void };
type Status = 'idle' | 'pending' | 'unknown';
const fields = ['ID', 'Mật khẩu', 'Mã bí mật'] as const;

// RegisterWin.cpp, WinEx.cpp. The native frame has 10 stone rail segments and three 110x23 inputs.
export const RegisterPage = observer(function RegisterPage({ socket, close }: RegisterProps) {
  const viewport = useUiViewport();
  const [request] = useState(() => new RegistrationRequest());
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const id = useRef<HTMLInputElement>(null);
  const password = useRef<HTMLInputElement>(null);
  const pin = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const submittedId = useRef('');
  const locked = status !== 'idle';

  function uncertain() {
    request.clear();
    window.clearTimeout(timer.current);
    submittedId.current = '';
    setStatus('unknown');
    setError('Chưa rõ kết quả. Chọn lại kênh và thử đăng nhập trước khi đăng ký lại.');
    // Keep the form locked until channel selection disposes of this socket.
  }

  useEffect(() => {
    const isCurrent = (frame: DataView) => request.pending && !Session.isOffline &&
      Session.gsSocket === socket && AppState.uiState === UIState.Login && packetSocket(frame) === socket;
    const result = (frame: DataView) => {
      if (!isCurrent(frame)) return;
      const code = request.receive(socket, frame);
      if (code === undefined) return;
      window.clearTimeout(timer.current);
      const name = submittedId.current;
      submittedId.current = '';
      if (code === 1) { close(name); return; }
      setStatus('idle');
      setError(code === 0 ? 'Không tạo được tài khoản. ID có thể đã được dùng.' :
        'Máy chủ từ chối đăng ký. Kiểm tra mã bí mật hoặc thử lại sau.');
    };
    // The GS can send a login refusal instead of a registration result on version mismatch.
    const refusal = (frame: DataView) => {
      if (!isCurrent(frame) || frame.byteLength !== 5 || frame.getUint8(4) !== 6) return;
      window.clearTimeout(timer.current);
      request.clear();
      submittedId.current = '';
      setStatus('unknown');
      setError('Máy chủ từ chối thông tin hoặc phiên bản. Hãy chọn lại kênh.');
    };
    EventBus.on('Muss2Registration', result);
    EventBus.on('LoginResponse', refusal);
    return () => {
      EventBus.off('Muss2Registration', result);
      EventBus.off('LoginResponse', refusal);
      window.clearTimeout(timer.current);
      request.clear();
      submittedId.current = '';
    };
  }, [request, socket, close]);

  useEffect(() => {
    const escape = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape' || ev.isComposing || ev.repeat || MsgBox.msgWin || MuWindows.isOpen('options')) return;
      ev.preventDefault();
      if (status === 'idle' && !request.pending) close();
      if (status === 'unknown') Session.cancelLogin();
    };
    window.addEventListener('keydown', escape, true);
    return () => window.removeEventListener('keydown', escape, true);
  }, [request, close, status]);

  function submit(tick: number) {
    if (locked || request.pending || Session.loginProcessing || Session.isOffline || Session.transferringMap ||
        AppState.uiState !== UIState.Login || MsgBox.msgWin || MuWindows.isOpen('options')) return;
    if (!window.isSecureContext) {
      setError('Cần mở trang bằng HTTPS hoặc trên máy cục bộ.');
      return;
    }
    if (!id.current || !password.current || !pin.current) return;
    const input = { id:id.current.value, password:password.current.value, pin:pin.current.value };
    const problem = registrationError(input);
    if (problem) { setError(problem); return; }
    if (Session.gsSocket !== socket || socket.readyState !== WebSocket.OPEN) {
      setStatus('unknown'); setError('Đã mất kết nối. Hãy chọn lại kênh.'); return;
    }
    if (!request.begin(socket)) return;
    submittedId.current = input.id;
    setError('');
    setStatus('pending');
    password.current.value = '';
    pin.current.value = '';
    let packet: DataView | undefined;
    try {
      packet = registrationPacket(input, {
        version:gameVersion.clientVersionBytes, serial:gameVersion.serialBytes,
        tick,
      });
      timer.current = window.setTimeout(uncertain, 15000);
      Session.sendToGS(packet);
    } catch {
      uncertain();
    } finally {
      if (packet) new Uint8Array(packet.buffer).fill(0);
    }
  }

  return <div className="login-page">
    <MuLogo top={viewport.height < 400 ? 7 : 25}/>
    <section className="pc-registration"
      style={{ top: Math.max(94, Math.min(viewport.height / 2, viewport.height - 173)) }} role="dialog" aria-label="Tạo tài khoản" aria-busy={status === 'pending'}>
      <OptionsFrame width={213} height={188}/>
      <h2>TẠO TÀI KHOẢN</h2>
      <form autoComplete="off" onSubmit={e => { e.preventDefault(); submit(Math.floor(e.timeStamp) >>> 0); }}
        onKeyDown={e => { if (e.key === 'Enter' && (e.repeat || e.nativeEvent.isComposing)) e.preventDefault(); }}>
        {fields.map((label, i) => <label key={label}>
          <span className="login-label" style={{left:13,top:62+i*25}}>{label}</span>
          <MuSpriteFrame file="login_me_but_shorter.OZT" width={110} height={23}
            style={{position:'absolute',left:80,top:55+i*25}}>
            <input className="login-input" aria-label={label} ref={[id,password,pin][i]}
              autoFocus={i===0} disabled={locked} type={i ? 'password':'text'}
              inputMode={i===2?'numeric':'text'} autoCapitalize="none" autoCorrect="off" spellCheck={false}
              autoComplete={i===1?'new-password':'off'} />
          </MuSpriteFrame>
        </label>)}
        <RegisterButton disabled={locked}/>
        <RegisterButton disabled={locked} cancel={() => { if (!request.pending) close(); }}/>
      </form>
      <div className="pc-register-message">
        {error ? <span role="alert">{error}</span> : status === 'pending'
          ? <span role="status">Đang chờ máy chủ xác nhận…</span>
          : <span>ID 4–10 chữ hoặc số · Mã bí mật 7 số<br/>Dùng mật khẩu và mã riêng để thử.</span>}
        {status === 'unknown' && <button type="button" onClick={() => Session.cancelLogin()}>Chọn lại máy chủ</button>}
      </div>
    </section>
  </div>;
});
