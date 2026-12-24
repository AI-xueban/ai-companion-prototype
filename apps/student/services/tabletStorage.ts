// This standalone edition never reads or clears another prototype's storage.
const PREFIX = 'ai-companion:composition:';
function isolatedStorage(kind: 'localStorage' | 'sessionStorage'): Storage {
  const store = () => window[kind];
  const keys = () => Array.from({length: store().length}, (_,i) => store().key(i)!).filter(k => k?.startsWith(PREFIX));
  return {
    get length() { return keys().length; },
    key(index: number) { return keys()[index]?.slice(PREFIX.length) ?? null; },
    getItem(key: string) { return store().getItem(PREFIX + key); },
    setItem(key: string, value: string) { store().setItem(PREFIX + key, value); },
    removeItem(key: string) { store().removeItem(PREFIX + key); },
    clear() { keys().forEach(key => store().removeItem(key)); }
  };
}
export const tabletLocalStorage = isolatedStorage('localStorage');
export const tabletSessionStorage = isolatedStorage('sessionStorage');
