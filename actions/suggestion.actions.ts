import * as suggestionService from "@/services/suggestion.service";

interface ImportSuggestionsState {
  error?: string;
  month?: string;
  count?: number;
}

/** Importa o arquivo da pesquisa mensal de sugestões. */
export async function importSuggestionsAction(text: string): Promise<ImportSuggestionsState> {
  try {
    return await suggestionService.importSuggestions(text);
  } catch {
    return { error: "Não foi possível importar. Nada foi alterado, tente de novo." };
  }
}
