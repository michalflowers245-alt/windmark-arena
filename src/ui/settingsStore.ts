import { getSave, updateSettings } from '../save';
export interface GameSettings { particles: boolean; screenShake: boolean; masterVolume: number; showTips: boolean; vibration: boolean; }
export function loadSettings(): GameSettings {
  const s = getSave().settings;
  return { particles: s.particles !== false, screenShake: s.screenShake !== false, masterVolume: s.masterVolume, showTips: s.showTips, vibration: s.vibration };
}
export function saveSettings(partial: Partial<GameSettings>): GameSettings { updateSettings(partial); return loadSettings(); }
export function particlesEnabled() { return loadSettings().particles; }
export function shakeEnabled() { return loadSettings().screenShake; }
