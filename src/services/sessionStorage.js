import AsyncStorage from '@react-native-async-storage/async-storage';
import {Platform} from 'react-native';

const SESSION_KEY = 'glowmate_auth_session_v1';
const ONBOARDING_KEY = 'glowmate_onboarding_complete_v1';

function getStorage() {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return AsyncStorage;
}

export function getInitialOnboardingCompleteSync() {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.localStorage) return false;
  return window.localStorage.getItem(ONBOARDING_KEY) === 'true';
}

export async function loadOnboardingComplete() {
  try {
    return (await getStorage().getItem(ONBOARDING_KEY)) === 'true';
  } catch {
    return false;
  }
}

export async function saveOnboardingComplete(value = true) {
  try {
    await getStorage().setItem(ONBOARDING_KEY, value ? 'true' : 'false');
  } catch {
    // Ignore storage write errors
  }
}

export function getInitialSessionSync() {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.token) {
          return parsed;
        }
      }
    } catch {
      return null;
    }
  }
  return null;
}

export async function loadAuthSession() {
  if (Platform.OS === 'web') {
    return getInitialSessionSync();
  }
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.token ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveAuthSession(session) {
  const payload = JSON.stringify(session);
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(SESSION_KEY, payload);
      return;
    } catch {
      // Fallback to AsyncStorage
    }
  }
  try {
    await AsyncStorage.setItem(SESSION_KEY, payload);
  } catch {
    // Ignore storage write errors
  }
}

export async function clearAuthSession() {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
  }
  try {
    await AsyncStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}
