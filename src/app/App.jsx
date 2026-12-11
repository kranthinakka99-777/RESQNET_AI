import { useEffect, useState } from 'react';
import { FluentProvider, createDarkTheme, createLightTheme } from '@fluentui/react-components';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from '../components/AuthProvider.jsx';
import { AppRoutes } from './routes.jsx';

const brandRamp = {
  10: '#052A32', 20: '#06404B', 30: '#075866', 40: '#087181',
  50: '#0B8B9B', 60: '#109FB0', 70: '#20C4D8', 80: '#4DD2E2',
  90: '#76DCEA', 100: '#9AE5F0', 110: '#B5EDF5', 120: '#CBF3F8',
  130: '#DDF7FA', 140: '#EAFBFC', 150: '#F4FDFE', 160: '#FBFFFF',
};

const themes = { light: createLightTheme(brandRamp), dark: createDarkTheme(brandRamp) };

function getStoredMode() {
  const storedMode = window.localStorage.getItem('app-theme');
  return ['light', 'dark', 'system'].includes(storedMode) ? storedMode : 'system';
}

export function App() {
  const [mode, setMode] = useState(getStoredMode);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const isDark = mode === 'dark' || (mode === 'system' && systemDark);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const updateSystemTheme = (event) => setSystemDark(event.matches);
    media.addEventListener('change', updateSystemTheme);
    return () => media.removeEventListener('change', updateSystemTheme);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  }, [isDark]);

  function changeTheme(nextMode) {
    setMode(nextMode);
    window.localStorage.setItem('app-theme', nextMode);
  }

  return <FluentProvider theme={isDark ? themes.dark : themes.light} className="fluent-root">
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AppRoutes mode={mode} onThemeChange={changeTheme} />
      </AuthProvider>
    </MotionConfig>
  </FluentProvider>;
}