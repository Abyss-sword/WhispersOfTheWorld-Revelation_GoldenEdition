import { useRef, useState } from 'preact/hooks';
import { activeProfileId } from '../engine/profiles';
import { exportProfileBackup, importProfileBackup } from '../engine/profile-backup';
import { QuotaError } from '../engine/storage/kv';
import { endSession, savesRevision } from '../app/game';
import { navigate } from '../app/router';
import { confirm } from '../app/dialog';
import { toast } from '../app/toast';
import { tr } from '../app/i18n';

export function ProfileBackupControls() {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  function download() {
    const pid = activeProfileId.value;
    if (!pid) return;
    try {
      const blob = new Blob([JSON.stringify(exportProfileBackup(pid))], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `wotw-profile-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { toast(tr('档案备份失败，请检查存储是否可用。', 'Could not export the profile. Check storage availability.'), 'error'); }
  }
  async function restore(input: File) {
    if (input.size > 30 * 1024 * 1024) { toast(tr('备份文件过大。', 'Backup file is too large.'), 'error'); return; }
    setBusy(true);
    try {
      const data: unknown = JSON.parse(await input.text());
      if (!(await confirm(tr('将从备份创建一个新档案并切换过去，原档案完整保留。继续？', 'Create and switch to a new profile from this backup? Your existing profile will be preserved.')))) return;
      const profile = importProfileBackup(data);
      endSession();
      savesRevision.value++;
      navigate('title', { replace: true });
      toast(tr(`已恢复到新档案「${profile.name}」。`, `Restored into new profile “${profile.name}”.`), 'success');
    } catch (e) { toast(e instanceof QuotaError ? tr('空间不足，导入已撤销；原档案未改变。', 'Not enough storage. Import was rolled back; your original profile is unchanged.') : tr('备份格式、版本或校验不正确，未导入。', 'Backup format, version or checksum is invalid. Nothing was imported.'), 'error'); }
    finally { setBusy(false); }
  }
  return <div class="profile-backup-controls">
    <p class="muted small">{tr('完整档案包含存档、背包、成就、已读、图鉴、音乐与影像解锁、路线检查点和组牌偏好。设备设置单独保留。', 'Full backups include saves, inventory, achievements, reading history, collections, route checkpoints and deck preferences. Device settings stay separate.')}</p>
    <div class="row"><button class="btn small" disabled={busy || !activeProfileId.value} onClick={download}>{tr('导出完整档案', 'Export full profile')}</button>
      <button class="btn small" disabled={busy} onClick={() => file.current?.click()}>{tr('导入完整档案', 'Import full profile')}</button></div>
    <input ref={file} type="file" hidden accept="application/json,.json" onChange={(e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) void restore(f); (e.target as HTMLInputElement).value = ''; }} />
  </div>;
}
