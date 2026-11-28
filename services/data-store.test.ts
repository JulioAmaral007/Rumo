/** A fila de gravações: o que a tela mostra enquanto o banco responde, e quando ele falha. */
import { describe, expect, it, vi } from "vitest";

import { createStore, type Store } from "@/lib/data/store";

async function loadedStore(load: () => Promise<number[]> = async () => []) {
  const store = createStore(load);
  await store.refresh();
  return store;
}

const add = (value: number) => (data: number[]) => [...data, value];

const shown = (store: Store<number[]>) => {
  const state = store.getState();
  return state.status === "ready" ? state.data : state.status;
};

describe("fila de gravações", () => {
  it("sem os dados carregados, nada é gravado", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const store = createStore<number[]>(async () => {
      throw new Error("sem rede");
    });
    await store.refresh();
    const persist = vi.fn(async () => {});

    expect(shown(store)).toBe("error");
    await expect(store.write(add(1), persist)).rejects.toThrow();
    expect(persist).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it("mostra na hora e grava na ordem", async () => {
    const store = await loadedStore();
    const saved: number[] = [];
    const first = store.write(add(1), async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      saved.push(1);
    });
    const second = store.write(add(2), async () => {
      saved.push(2);
    });

    expect(shown(store)).toEqual([1, 2]);
    expect(store.hasPendingWrites()).toBe(true);
    await Promise.all([first, second]);
    expect(saved).toEqual([1, 2]);
    expect(store.hasPendingWrites()).toBe(false);
  });

  it("se uma gravação falha, a tela volta ao que o banco confirmou", async () => {
    let remote: number[] = [];
    const store = await loadedStore(async () => remote);
    const failed = store.write(add(1), async () => {
      throw new Error("sem rede");
    });
    const saved = store.write(add(2), async () => {
      remote = [2];
    });

    await expect(failed).rejects.toThrow("sem rede");
    await saved;
    expect(shown(store)).toEqual([2]);
  });
});
