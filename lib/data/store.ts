/**
 * A cópia em memória do que está no banco. A tela lê daqui, sem esperar a rede: cada gravação aparece na
 * hora e vai para o banco numa fila, na ordem em que foi feita. Se uma falhar, a tela volta ao que o banco
 * confirmou.
 */
type StoreState<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

export interface Store<T> {
  subscribe: (listener: () => void) => () => void;
  getState: () => StoreState<T>;
  /** No servidor não há sessão nem dados. */
  getServerState: () => StoreState<T>;
  /** Os dados carregados. Sem eles lança erro: gravar por cima do que não foi lido apagaria o que há no banco. */
  getData: () => T;
  /** Busca de novo no banco. Não faz nada enquanto há gravação na fila. */
  refresh: () => Promise<void>;
  /** Carrega se ainda não há dados; com eles, não faz nada (as gravações já estão na cópia em memória). */
  ensureLoaded: () => Promise<void>;
  /** Busca de novo só se a última carga confirmada tem mais de `maxAgeMs`. */
  refreshIfStale: (maxAgeMs: number) => Promise<void>;
  /** Tenta carregar de novo depois de uma falha. */
  retry: () => Promise<void>;
  /** `change` precisa ser pura: é aplicada na tela e, depois da confirmação, na cópia do banco. */
  write: (change: (data: T) => T, persist: () => Promise<void>) => Promise<void>;
  /** Uma troca que não dá para prever na tela (importar backup): grava e carrega tudo de novo. */
  replace: (persist: () => Promise<void>) => Promise<void>;
  hasPendingWrites: () => boolean;
}

export function createStore<T>(load: () => Promise<T>): Store<T> {
  const initial: StoreState<T> = { status: "loading" };
  let state: StoreState<T> = initial;
  /** O que o banco já confirmou: é para onde a tela volta se uma gravação falhar. */
  let confirmed: { data: T } | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  let pending = 0;
  let revision = 0;
  let hasFailure = false;
  let loading: Promise<void> | null = null;
  /** Quando o banco respondeu por último (0 = nunca). */
  let loadedAt = 0;
  const listeners = new Set<() => void>();

  function emit(next: StoreState<T>): void {
    state = next;
    listeners.forEach((listener) => listener());
  }

  function accept(data: T): void {
    confirmed = { data };
    loadedAt = Date.now();
    emit({ status: "ready", data });
  }

  function getData(): T {
    if (state.status !== "ready") throw new Error("Os dados ainda não foram carregados");
    return state.data;
  }

  function refresh(): Promise<void> {
    if (loading) return loading;
    if (pending > 0) return Promise.resolve();

    const startedAt = revision;
    loading = load()
      .then((data) => {
        // Se algo foi gravado enquanto a resposta vinha, ela já está velha.
        if (revision === startedAt) accept(data);
      })
      .catch((error: unknown) => {
        // O erro do Supabase não é um `Error` e o console o mostra como `{}`: as propriedades vão explícitas.
        if (error instanceof Error) console.error("[store:load]", error);
        else console.error("[store:load]", JSON.stringify(error, Object.getOwnPropertyNames(Object(error))));
        // Com a tela já carregada, uma atualização que falha não a derruba.
        if (state.status !== "ready") emit({ status: "error" });
      })
      .finally(() => {
        loading = null;
      });
    return loading;
  }

  async function enqueue(task: () => Promise<void>): Promise<void> {
    revision++;
    pending++;
    const result = queue.then(task);
    queue = result.catch(() => undefined);
    try {
      await result;
    } catch (error) {
      hasFailure = true;
      throw error;
    } finally {
      pending--;
      // Com a fila vazia, desfaz na tela o que não foi gravado.
      if (pending === 0 && hasFailure && confirmed) {
        hasFailure = false;
        emit({ status: "ready", data: confirmed.data });
        void refresh();
      }
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getState: () => state,
    getServerState: () => initial,
    getData,
    refresh,
    ensureLoaded() {
      return state.status === "ready" ? Promise.resolve() : refresh();
    },
    refreshIfStale(maxAgeMs) {
      return Date.now() - loadedAt > maxAgeMs ? refresh() : Promise.resolve();
    },
    retry() {
      emit(initial);
      return refresh();
    },
    async write(change, persist) {
      const next = change(getData());
      // Entra na fila antes de avisar a tela: quem reagir já enxerga a gravação pendente.
      const saved = enqueue(async () => {
        await persist();
        if (confirmed) confirmed = { data: change(confirmed.data) };
      });
      emit({ status: "ready", data: next });
      await saved;
    },
    async replace(persist) {
      getData();
      await enqueue(persist);
      try {
        accept(await load());
      } catch (error) {
        console.error(error);
        // O banco já mudou: mostrar os dados antigos enganaria.
        emit({ status: "error" });
      }
    },
    hasPendingWrites: () => pending > 0,
  };
}
