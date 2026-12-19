import { createContext, useContext } from 'react';
import { useApp } from './AppContext.js';

export const startupBackground = '#151515';

const light = {
  dark: false,
  bg: '#EDF3F0', ambient: '#E1EEE7', surface: '#F9FCFA', raised: '#FCFEFC',
  panel: ['#FCFEFC', '#F1F7F3'], tab: '#F7FBF8', field: '#F3F8F5',
  line: '#CBDBD2', edge: '#CBDBD2', soft: '#DFEBE5', selection: '#D8EAE0',
  text: '#142B24', muted: '#4F665B', accent: '#17664E', accentText: '#F6FFF9',
  primary: ['#237A5C', '#145640'], positive: '#165C45', danger: '#9F3B3A',
  dangerSoft: '#F5E3E1', chart: '#55977E',
  hero: ['#215E49', '#174A3A', '#102D27'], heroEdge: '#498E75',
  heroText: '#F7FFF9', heroMuted: '#E3F5EA', heroAccent: '#D8F1A1', overlay: '#0C1C17A6'
};

const dark = {
  dark: true,
  bg: startupBackground, ambient: '#222222', surface: '#252525', raised: '#2E2E2E',
  panel: ['#2B2B2B', '#212121'], tab: '#1B1B1B', field: '#1D1D1D',
  line: '#464646', edge: '#555555', soft: '#303030', selection: '#393939',
  text: '#F2F2F2', muted: '#BEBEBE', accent: '#E1E1E1', accentText: '#1C1C1C',
  primary: ['#F0F0F0', '#C8C8C8'], positive: '#BDE8CB', danger: '#FFB9AE',
  dangerSoft: '#432B2B', chart: '#929292',
  hero: ['#3E3E3E', '#2E2E2E', '#222222'], heroEdge: '#646464',
  heroText: '#FAFAFA', heroMuted: '#DEDEDE', heroAccent: '#E6E6E6', overlay: '#080808BC'
};

const ThemeContext = createContext(light);

export function ThemeProvider({ children }) {
  const { preferences } = useApp();
  return <ThemeContext.Provider value={preferences.theme === 'dark' ? dark : light}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
