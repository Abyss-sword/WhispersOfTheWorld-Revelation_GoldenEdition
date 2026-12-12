import { useState, useRef, useEffect } from 'preact/hooks';
import { profiles, createProfile, selectProfile, deleteProfile, renameProfile, MAX_PROFILE_NAME, ProfileStore, type Profile } from '../engine/profiles';
import { t, formatDate, formatDuration, type MessageKey } from '../app/i18n';
import { confirm } from '../app/dialog';
import { navigate } from '../app/router';
import { Modal, uiClick } from '../ui/kit';
import { useKeys } from '../app/input';

const AVATAR_COLORS = ['#c0504d', '#4f81bd', '#9bbb59', '#8064a2', '#f79646', '#4bacc6', '#d4a017', '#7f7f7f'];

function errorText(e: unknown): string {
  const code = e instanceof Error ? e.message : '';
  return code === 'empty-name' || code === 'duplicate-name' ? t(`profiles.err.${code}` as MessageKey) : String(e);
}

function NameForm(props: { initial?: string; submitLabel: string; onSubmit: (name: string) => void; onCancel?: () => void }) {
  const [name, setName] = useState(props.initial ?? '');
  const [err, setErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  return (
    <form
      class="name-form"
      onSubmit={(e) => {
        e.preventDefault();
        try {
          props.onSubmit(name);
        } catch (x) {
          setErr(errorText(x));
        }
      }}
    >
      <label for="profile-name">{t('profiles.name')}</label>
      <input id="profile-name" ref={input} value={name} maxLength={MAX_PROFILE_NAME} autocomplete="off" onInput={(e) => (setName((e.target as HTMLInputElement).value), setErr(null))} />
      {err && <p class="form-error" role="alert">{err}</p>}
      <div class="row end">
        {props.onCancel && (
          <button type="button" class="btn" onClick={props.onCancel}>
            {t('common.cancel')}
          </button>
        )}
        <button type="submit" class="btn primary">
          {props.submitLabel}
        </button>
      </div>
    </form>
  );
}

function ProfileCard({ p, onRename }: { p: Profile; onRename: () => void }) {
  const playtime = new ProfileStore(p.id).playtime;
  return (
    <li class="profile-card">
      <button
        class="profile-main"
        onClick={() => {
          uiClick();
          selectProfile(p.id);
          navigate('title', { replace: true });
        }}
      >
        <span class="avatar" style={{ background: AVATAR_COLORS[p.color % AVATAR_COLORS.length] }} aria-hidden="true">
          {[...p.name][0]?.toUpperCase()}
        </span>
        <span class="profile-name">{p.name}</span>
        <span class="profile-meta">{t('profiles.lastPlayed', { date: formatDate(p.lastPlayedAt) })}</span>
        <span class="profile-meta">{t('profiles.playtime', { time: formatDuration(playtime) })}</span>
      </button>
      <div class="profile-tools">
        <button class="btn small ghost" onClick={onRename}>
          {t('common.rename')}
        </button>
        <button
          class="btn small ghost danger"
          onClick={async () => {
            if (await confirm(t('profiles.deleteConfirm', { name: p.name }), { danger: true, confirmLabel: t('common.delete') })) deleteProfile(p.id);
          }}
        >
          {t('common.delete')}
        </button>
      </div>
    </li>
  );
}

export function Profiles() {
  const list = [...profiles.value].sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
  const [creating, setCreating] = useState(list.length === 0);
  const [renaming, setRenaming] = useState<Profile | null>(null);
  useKeys(() => false);

  return (
    <section class="profiles" data-scope>
      <h1>{t('profiles.title')}</h1>
      <p class="subtitle">{t('profiles.subtitle')}</p>
      <ul class="profile-list">
        {list.map((p) => (
          <ProfileCard key={p.id} p={p} onRename={() => setRenaming(p)} />
        ))}
        <li class="profile-card new">
          <button class="profile-main" onClick={() => setCreating(true)}>
            <span class="avatar plus" aria-hidden="true">
              +
            </span>
            <span class="profile-name">{t('profiles.new')}</span>
          </button>
        </li>
      </ul>
      {creating && (
        <Modal title={t('profiles.new')} onClose={() => list.length && setCreating(false)}>
          <NameForm
            submitLabel={t('profiles.create')}
            onCancel={list.length ? () => setCreating(false) : undefined}
            onSubmit={(name) => {
              createProfile(name);
              navigate('title', { replace: true });
            }}
          />
        </Modal>
      )}
      {renaming && (
        <Modal title={t('profiles.renameTitle')} onClose={() => setRenaming(null)}>
          <NameForm
            initial={renaming.name}
            submitLabel={t('common.confirm')}
            onCancel={() => setRenaming(null)}
            onSubmit={(name) => {
              renameProfile(renaming.id, name);
              setRenaming(null);
            }}
          />
        </Modal>
      )}
    </section>
  );
}
