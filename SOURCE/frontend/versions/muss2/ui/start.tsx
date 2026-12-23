import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Ecs } from '@/ecs/current';
import { ENUM_WORLD } from '@/core/types';
import { Loading } from '@/controllers/loading';
import { pregameLoad } from '@/controllers/loading/pregameLoad';
import { AppState, UIState } from '@/controllers/interface/uiState';
import { setSceneCovered } from '@/controllers/render/sceneCover';
import { DirectLogin } from '@/modules/servers/directLogin';
import { ServerConfig } from '@/modules/servers/serverConfig';
import { Session } from '@/modules/session';
import { nativeData } from '../data';

export const NativeStart = observer(function NativeStart() {
  const [slow, setSlow] = useState(false);
  const loginLoaded = !Loading.sceneLoading && !!Ecs.world?.terrain && Ecs.world.mapIndex === ENUM_WORLD.WD_55LOGINSCENE;
  const warmed = pregameLoad.characters;
  const ready = loginLoaded && warmed >= 1 && DirectLogin.checked;
  const progress = Math.min(100, Math.floor(70 * (loginLoaded ? 1 : Loading.loadingProgress) + 30 * warmed));

  useEffect(() => {
    setSceneCovered(true);
    const timer = window.setTimeout(() => setSlow(true), 30000);
    return () => {
      window.clearTimeout(timer);
      setSceneCovered(false);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      if (AppState.uiState !== UIState.Preloader || ServerConfig.isEmpty) return;
      ServerConfig.markPlayed(ServerConfig.active.id);
      Session.playOnline();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [ready]);

  return (
    <div className="native-start" style={{ backgroundImage: 'url(' + nativeData.sceneArt?.loading + ')' }}>
      <div role="progressbar" aria-label="Đang tải" aria-valuenow={progress}>
        <div style={{ transform: 'scaleX(' + progress / 100 + ')' }} />
      </div>
      {slow && <a href={location.href + '&worlds=1'}>Đang tải {progress}% · Mở danh sách máy chủ</a>}
    </div>
  );
});
