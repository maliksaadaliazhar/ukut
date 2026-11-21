import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://kiwoagrrlqxjxptgsuuy.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_9y6AhUU0q699QWJkZBqbMA_fDhuYywn';

// Custom storage adapter for chrome.storage.local
// Service workers and content scripts can't use localStorage
const chromeStorageAdapter = {
  getItem: async (key) => {
    const result = await chrome.storage.local.get(key);
    return result[key] ?? null;
  },
  setItem: async (key, value) => {
    await chrome.storage.local.set({ [key]: value });
  },
  removeItem: async (key) => {
    await chrome.storage.local.remove(key);
  },
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: chromeStorageAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
