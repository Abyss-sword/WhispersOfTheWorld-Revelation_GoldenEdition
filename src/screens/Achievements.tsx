import { useEffect } from 'preact/hooks';
import { t, lang, formatDate, type MessageKey } from '../app/i18n';
import { navigate } from '../app/router';
import { profileStore } from '../engine/profiles';
import { experienceReady } from '../app/experience';
import { bgUrl } from '../engine/assets';
import { ACHIEVEMENTS, type AchievementCategory, type AchievementDef } from '../data/achievements';
import { Screen } from '../ui/kit';

const CATEGORIES: AchievementCategory[] = ['ending', 'item', 'battle', 'special'];

function Item({ a, at }: { a: AchievementDef; at: number | undefined }) {
  const zh = lang() === 'zh';
  const state = at ? 'unlocked' : a.unavailable ? 'unavailable' : 'locked';
  const name = zh ? a.name : a.enName;
  const condition = zh ? a.description : a.enDescription;
  return (
    <li class={`ach ${state}`} tabIndex={0} aria-label={`${name}. ${condition}`}>
      <span class="ach-icon" aria-hidden="true">
        {at ? '★' : '☆'}
      </span>
      <div class="ach-body">
        <div class="ach-name">
          {name}
          <small>{zh ? a.enName : a.name}</small>
        </div>
        <p class="ach-desc">{condition}</p>
        <p class="ach-meta">{at ? t('ach.unlockedAt', { date: formatDate(at) }) : a.unavailable ? t('ach.unavailable') : t('common.locked')}</p>
      </div>
    </li>
  );
}

export function Achievements() {
  const store = profileStore();
  void store?.revision.value;
  const ready = experienceReady.value;
  useEffect(() => { void import('../app/reconcile').then((m) => m.reconcileExperience()); }, []);
  const got = ready ? (store?.achievements() ?? {}) : {};
  const counted = ACHIEVEMENTS.filter((a) => !a.unavailable);
  const n = counted.filter((a) => got[a.id]).length;

  return (
    <Screen title={t('ach.title')} onBack={() => navigate('title')} bg={bgUrl('sc0.1/0-1-1.webp')} class="achievements-screen">
      <p class="progress-line">
        {t('ach.progress', { n, total: counted.length })}
        <progress max={counted.length} value={n} />
      </p>
      {CATEGORIES.map((c) => (
        <section key={c} class="ach-group" aria-labelledby={`ach-${c}`}>
          <h2 id={`ach-${c}`}>{t(`ach.cat.${c}` as MessageKey)}</h2>
          <ul class="ach-list">
            {ACHIEVEMENTS.filter((a) => a.category === c).map((a) => (
              <Item key={a.id} a={a} at={got[a.id]} />
            ))}
          </ul>
        </section>
      ))}
    </Screen>
  );
}
