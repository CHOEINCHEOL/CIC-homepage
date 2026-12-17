import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

const KEY = 'pg.largeText';

type Store = { largeText: boolean; setLargeText: (v: boolean) => void; scale: number };

const UiSettingsContext = createContext<Store>({ largeText: false, setLargeText: () => {}, scale: 1 });

/** 글씨 크게 보기 설정 (이 기기에 저장되어 다음에 열어도 유지) */
export function UiSettingsProvider({ children }: { children: ReactNode }) {
  const [largeText, setLarge] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => v === '1' && setLarge(true))
      .catch(() => {});
  }, []);

  const setLargeText = (v: boolean) => {
    setLarge(v);
    AsyncStorage.setItem(KEY, v ? '1' : '0').catch(() => {});
  };

  return <UiSettingsContext value={{ largeText, setLargeText, scale: largeText ? 1.2 : 1 }}>{children}</UiSettingsContext>;
}

export function useUiSettings() {
  return use(UiSettingsContext);
}
