import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { STORAGE_KEYS } from '../constants/storage';

type AppState = {
  hydrated: boolean;
  onboardingDone: boolean;
  setHydrated: (value: boolean) => void;
  completeOnboarding: () => Promise<void>;
  hydrate: () => Promise<void>;
};

export const useAppStore = create<AppState>((set) => ({
  hydrated: false,
  onboardingDone: false,
  setHydrated: (value) => set({ hydrated: value }),
  completeOnboarding: async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_DONE, '1');
    set({ onboardingDone: true });
  },
  hydrate: async () => {
    try {
      const flag = await AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_DONE);
      set({ onboardingDone: flag === '1', hydrated: true });
    } catch {
      set({ hydrated: true });
    }
  },
}));
