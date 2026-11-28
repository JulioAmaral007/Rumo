/**
 * Acesso ao localStorage. Quem lê se inscreve em `subscribeStorage` e é avisado a cada
 * gravação — desta aba (evento próprio) ou de outra (evento `storage` do navegador).
 */
const CHANGE_EVENT = "rumo:storage-changed";

export function readStorage(key: string): string | null {
  return window.localStorage.getItem(key);
}

export function writeStorage(key: string, value: unknown): void {
  window.localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeStorage(callback: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
