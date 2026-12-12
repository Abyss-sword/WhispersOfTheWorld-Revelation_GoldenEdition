import { t, pick } from '../app/i18n';
import { navigate } from '../app/router';
import { assetUrl, bgUrl } from '../engine/assets';
import { TEAM } from '../data/team';
import { Screen } from '../ui/kit';

export function About() {
  return (
    <Screen title={t('about.title')} onBack={() => navigate('title')} bg={bgUrl('sc4.1/4-1-1.webp')} class="about-screen">
      <header class="about-intro">
        <h2>{t('about.credits')}</h2>
      </header>
      <article class="member maker">
        <div class="member-body">
          <h3>Abyss</h3>
          <p class="member-role">{t('about.abyssRole')}</p>
          <p class="member-bio">{t('about.abyssBio')}</p>
          <a class="btn small" href="https://github.com/Abyss-sword" target="_blank" rel="noreferrer">
            {t('about.visit')}
          </a>
        </div>
      </article>
      <section class="about-original">
        <p class="about-kicker">{t('about.original')}</p>
        <h2>{t('about.team')}</h2>
        <ul class="team-grid">
          {TEAM.map((m) => (
            <li key={m.id} class="member">
              <img src={assetUrl(`images/about_us/detail/${m.photo}`)} alt="" loading="lazy" decoding="async" />
              <div class="member-body">
                <h3>{m.handle.toUpperCase()}</h3>
                <p class="member-role">{pick(m.role)}</p>
                <p class="member-bio">{pick(m.bio)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <footer class="about-credits">
        <p>{t('about.engine')}</p>
        <p>{t('about.privacy')}</p>
        <p>{t('about.version', { v: __APP_VERSION__ })}</p>
      </footer>
    </Screen>
  );
}
