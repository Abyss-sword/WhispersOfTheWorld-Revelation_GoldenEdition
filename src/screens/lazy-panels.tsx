import { lazy } from 'preact/compat';

export const SavesPanel = lazy(() => import('./SavesPanel').then((module) => ({ default: module.SavesPanel })));
export const SettingsPanel = lazy(() => import('./SettingsPanel').then((module) => ({ default: module.SettingsPanel })));
