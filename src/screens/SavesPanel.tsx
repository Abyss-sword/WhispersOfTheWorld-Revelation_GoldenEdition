import { useMemo, useRef, useState } from 'preact/hooks';
import { activeProfileId } from '../engine/profiles';
import { listSaves, renameSave, exportSaves, importSaves, savesBytes, manualSlot, autoSlot, MANUAL_SLOTS, AUTO_SLOTS, SLOTS_PER_PAGE, QUICK_SLOT, type SaveMeta } from '../engine/saves';
import { session, saveTo, loadSlot, deleteSave, savesRevision } from '../app/game';
import { t, formatDate, formatDuration, formatBytes } from '../app/i18n';
import { confirm } from '../app/dialog';
import { toast } from '../app/toast';
import { QuotaError } from '../engine/storage/kv';
import { ProfileBackupControls } from './ProfileBackupControls';

type Tab = 'manual' | 'auto' | 'quick';

function slotsFor(tab: Tab, page: number): string[] {
  if (tab === 'quick') return [QUICK_SLOT];
  const total = tab === 'manual' ? MANUAL_SLOTS : AUTO_SLOTS;
  const make = tab === 'manual' ? manualSlot : autoSlot;
  const out: string[] = [];
  for (let i = page * SLOTS_PER_PAGE + 1; i <= Math.min(total, (page + 1) * SLOTS_PER_PAGE); i++) out.push(make(i));
  return out;
}

const pages = (tab: Tab) => (tab === 'quick' ? 1 : Math.ceil((tab === 'manual' ? MANUAL_SLOTS : AUTO_SLOTS) / SLOTS_PER_PAGE));

function SlotCard(props: { slot: string; meta: SaveMeta | undefined; mode: 'save' | 'load'; outdated: boolean; onDone: () => void }) {
  const { slot, meta, mode } = props;
  const [editing, setEditing] = useState(false);
  const pid = activeProfileId.value!;
  const canSave = mode === 'save' && slot.startsWith('m');
  const disabled = mode === 'load' ? !meta : !canSave;

  const act = async () => {
    if (mode === 'save') {
      if (meta && !(await confirm(t('saves.overwrite')))) return;
      if (await saveTo(slot, meta?.note)) props.onDone();
    } else if (meta) {
      if (session.value && !(await confirm(t('saves.loadConfirm')))) return;
      if (await loadSlot(slot)) props.onDone();
    }
  };

  return (
    <li class={`slot ${meta ? '' : 'empty'}`}>
      <button class="slot-main" disabled={disabled} onClick={act}>
        <div class="slot-thumb">{meta?.thumb ? <img src={meta.thumb} alt="" /> : <span>{meta ? '' : t('saves.empty')}</span>}</div>
        <div class="slot-info">
          <span class="slot-id">{slot === QUICK_SLOT ? 'Q' : slot.toUpperCase()}</span>
          {meta && (
            <>
              <span class="slot-date">{formatDate(meta.savedAt)}</span>
              <span class="slot-scene">{meta.sceneTitle ?? ''}</span>
              <span class="slot-text">
                {meta.speaker ? `${meta.speaker}：` : ''}
                {meta.text}
              </span>
              <span class="slot-meta">
                {formatDuration(meta.playtime)}
                {meta.note ? ` · ${meta.note}` : ''}
                {props.outdated ? ` · ${t('saves.outdated')}` : ''}
              </span>
            </>
          )}
        </div>
      </button>
      {meta && (
        <div class="slot-tools">
          {editing ? (
            <input
              class="slot-note"
              autofocus
              maxLength={40}
              placeholder={t('saves.notePlaceholder')}
              value={meta.note ?? ''}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === 'Escape') (e.target as HTMLInputElement).blur();
              }}
              onBlur={(e) => {
                renameSave(pid, slot, (e.target as HTMLInputElement).value);
                savesRevision.value++;
                setEditing(false);
              }}
            />
          ) : (
            <button class="btn small ghost" onClick={() => setEditing(true)}>
              {t('saves.note')}
            </button>
          )}
          <button
            class="btn small ghost danger"
            onClick={async () => {
              if (await confirm(t('saves.deleteConfirm'), { danger: true, confirmLabel: t('common.delete') })) deleteSave(slot);
            }}
          >
            {t('common.delete')}
          </button>
        </div>
      )}
    </li>
  );
}

export function SavesPanel({ mode, onDone }: { mode: 'save' | 'load'; onDone: () => void }) {
  void savesRevision.value;
  const pid = activeProfileId.value;
  const index = pid ? listSaves(pid) : {};
  const [tab, setTab] = useState<Tab>(mode === 'save' ? 'manual' : 'manual');
  const [page, setPage] = useState(0);
  const file = useRef<HTMLInputElement>(null);
  const hash = session.value?.storyHash;
  const used = useMemo(() => (pid ? savesBytes(pid) : 0), [pid, savesRevision.value]);

  const tabs: [Tab, string][] = [
    ['manual', t('saves.manual')],
    ['auto', t('saves.auto')],
    ['quick', t('saves.quick')],
  ];

  const doExport = () => {
    if (!pid) return;
    const blob = new Blob([JSON.stringify(exportSaves(pid))], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `wotw-saves-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const doImport = async (f: File) => {
    if (!pid) return;
    try {
      const n = importSaves(pid, JSON.parse(await f.text()));
      savesRevision.value++;
      toast(t('saves.imported', { n }), 'success');
    } catch (e) {
      toast(e instanceof QuotaError ? t('toast.quota') : t('saves.importFailed'), 'error');
    }
  };

  return (
    <div class="saves-panel">
      <div class="saves-bar">
        <div class="tabs" role="tablist">
          {tabs.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} class={tab === id ? 'on' : ''} onClick={() => (setTab(id), setPage(0))}>
              {label}
            </button>
          ))}
        </div>
        {pages(tab) > 1 && (
          <div class="pager">
            {Array.from({ length: pages(tab) }, (_, i) => (
              <button key={i} class={page === i ? 'on' : ''} onClick={() => setPage(i)} aria-label={t('saves.page', { n: i + 1 })}>
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
      <ul class={`slot-grid ${tab === 'quick' ? 'single' : ''}`}>
        {slotsFor(tab, page).map((slot) => (
          <SlotCard key={slot} slot={slot} meta={index[slot]} mode={mode} outdated={!!hash && !!index[slot] && index[slot].storyHash !== hash} onDone={onDone} />
        ))}
      </ul>
      <footer class="saves-foot">
        <span class="muted">{t('saves.storage', { size: formatBytes(used) })}</span>
        <div class="row">
          <button class="btn small" onClick={doExport} disabled={!Object.keys(index).length}>
            {t('saves.export')}
          </button>
          <button class="btn small" onClick={() => file.current?.click()}>
            {t('saves.import')}
          </button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = (e.target as HTMLInputElement).files?.[0];
              if (f) void doImport(f);
              (e.target as HTMLInputElement).value = '';
            }}
          />
        </div>
      </footer>
      <ProfileBackupControls />
    </div>
  );
}
