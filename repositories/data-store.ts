import { createStore } from "@/lib/data/store";
import type { AppData } from "@/types/app-data";

import { fetchAppData } from "./database";

/** Os dados do usuário, carregados uma vez e compartilhados pelos repositórios. */
export const dataStore = createStore<AppData>(fetchAppData);
