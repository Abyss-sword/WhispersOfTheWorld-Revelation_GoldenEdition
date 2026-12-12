import { signal } from '@preact/signals';

export type Route = 'splash' | 'profiles' | 'title' | 'game' | 'saves' | 'settings' | 'achievements' | 'cards' | 'music' | 'about' | 'story' | 'endless';

const ROUTES: Route[] = ['splash', 'profiles', 'title', 'game', 'saves', 'settings', 'achievements', 'cards', 'music', 'about', 'story', 'endless'];

function parse(hash: string): Route {
  const r = hash.replace(/^#\/?/, '').split('?')[0] as Route;
  return ROUTES.includes(r) ? r : 'title';
}

/**
 * 基于 hash 的极简路由：刷新后能停在同一页面，浏览器后退键可用。
 * 没解锁音频（首次进入）时一律先显示 splash。
 */
export const route = signal<Route>(typeof location !== 'undefined' ? parse(location.hash) : 'title');

export function navigate(to: Route, { replace = false } = {}): void {
  route.value = to;
  const hash = `#/${to}`;
  if (typeof location === 'undefined' || location.hash === hash) return;
  if (replace) history.replaceState(null, '', hash);
  else history.pushState(null, '', hash);
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    route.value = parse(location.hash);
  });
}
