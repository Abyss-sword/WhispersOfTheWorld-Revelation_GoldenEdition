import { t } from '../app/i18n';
import { navigate } from '../app/router';
import { imageUrl } from '../engine/assets';
import { Screen } from '../ui/kit';
import { SavesPanel, SettingsPanel } from './lazy-panels';

/** 标题画面的「读取存档」：读档成功后由 loadSlot 跳转到游戏 */
export function SavesScreen() {
  return (
    <Screen title={t('saves.loadTitle')} onBack={() => navigate('title')} bg={imageUrl('ui/saves.webp')} class="saves-screen">
      <SavesPanel mode="load" onDone={() => {}} />
    </Screen>
  );
}

export function SettingsScreen() {
  return (
    <Screen title={t('settings.title')} onBack={() => navigate('title')} bg={imageUrl('ui/backlog.webp')} class="settings-screen">
      <SettingsPanel />
    </Screen>
  );
}
