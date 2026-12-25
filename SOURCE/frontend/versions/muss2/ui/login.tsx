import { useCallback, useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { runInAction } from 'mobx';
import { Session } from '@/modules/session';
import { gameVersion } from '@/version';
import { AppState, UIState } from '@/controllers/interface/uiState';
import { LoginPage } from '../../shared/ui/pages/login';
import { isMobileDevice } from '@/controllers/interface/mobile';
import { RegisterButton, RegisterPage } from './register';
import { loginInputError } from './login_fields';

const refusal: Record<string, string> = {
  'Error: InvalidPassword': 'ID hoặc mật khẩu không đúng (00). Kiểm tra Caps Lock.',
  'Error: AccountInvalid': 'Không xác thực được tài khoản (02). Kiểm tra chữ hoa, thường của ID.',
  'Error: AccountAlreadyConnected': 'Tài khoản đang đăng nhập ở thiết bị khác.',
  'Error: ServerIsFull': 'Máy chủ đã đầy. Hãy chọn kênh khác.',
  'Error: AccountBlocked': 'Tài khoản đang bị khóa.',
  'Error: WrongVersion': 'Phiên bản game không khớp với máy chủ.',
  'Error: ConnectionError': 'Máy chủ không thể xác thực tài khoản.',
  'Error: ConnectionClosed3Fails': 'Đăng nhập sai nhiều lần. Hãy chọn lại máy chủ.',
  'Error: TemporaryBlocked': 'Tài khoản tạm thời bị khóa.',
  'Error: undefined': 'Máy chủ từ chối đăng nhập.',
};

const describeError = (message: string) => refusal[message] ?? message;

export const NativeLogin = observer(function NativeLogin() {
  const [expired, setExpired] = useState(false);
  const socket = Session.gsSocket;
  const busy = Session.loginProcessing;
  const [creating, setCreating] = useState<WebSocket | null>(null);
  const [created, setCreated] = useState(false);
  const closeRegistration = useCallback((id?: string) => {
    runInAction(() => {
      if (id) Session.username = id;
      Session.password = '';
      Session.loginError = undefined;
    });
    setCreated(!!id);
    setCreating(null);
  }, []);
  useEffect(() => {
    if (!busy || !socket) return;
    const timer = setTimeout(() => {
      if (!Session.loginProcessing || Session.gsSocket !== socket || AppState.uiState !== UIState.Login) return;
      runInAction(() => {
        Session.disconnectFromGameServer();
        Session.loginProcessing = false;
        Session.password = '';
        setExpired(true);
      });
    }, 15_000);
    return () => clearTimeout(timer);
  }, [busy, socket]);

  if (expired) return (
    <section className="muss2-login-expired" role="alert">
      <strong>Máy chủ chưa phản hồi sau 15 giây.</strong>
      <p>Phiên đăng nhập đã đóng. Vui lòng chọn lại kênh để thử lại.</p>
      <button type="button" onClick={() => {
        Session.disconnectFromConnectServer();
        Session.cancelLogin();
        setExpired(false);
      }}>Chọn lại máy chủ</button>
    </section>
  );

  if (creating && creating === socket && !Session.isOffline) {
    return <RegisterPage socket={creating} close={closeRegistration}/>;
  }
  const registrationAction = !isMobileDevice() && !Session.isOffline && socket
    ? <RegisterButton disabled={busy} open={() => {
        if (Session.loginProcessing || socket !== Session.gsSocket || socket.readyState !== WebSocket.OPEN) return;
        runInAction(() => { Session.password = ''; Session.loginError = undefined; });
        setCreated(false);
        setCreating(socket);
      }}/>
    : undefined;
  return <LoginPage readInputsOnSubmit={!isMobileDevice()} serverLabel={isMobileDevice() ? undefined : gameVersion.label}
    pendingText="Đang đăng nhập…" errorText={describeError} validateInput={loginInputError}
    registrationAction={registrationAction}
    initialNotice={created ? 'Tạo tài khoản thành công. Hãy nhập mật khẩu.' : undefined} />;
});
