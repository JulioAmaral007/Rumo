/** O código do Postgres para "valor repetido numa coluna única" (`unique_violation`). */
const UNIQUE_VIOLATION = "23505";

/**
 * O banco recusou a gravação porque o registro já existe (outra pessoa ou outro aparelho gravou antes). Lê só o código
 * do erro: a mensagem do Supabase nunca vai para a tela.
 */
export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === UNIQUE_VIOLATION;
}
