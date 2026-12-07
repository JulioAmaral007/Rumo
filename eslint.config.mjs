import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const NO_DATABASE_ACCESS = [
  { name: "@/repositories/database", message: "Só os repositories falam com o banco. Use um service ou o dataStore." },
  { name: "@/repositories/rows", message: "rows.ts é detalhe do repository." },
];

const NO_SUPABASE_CLIENT = {
  group: ["@/lib/supabase/client", "@/lib/supabase/server"],
  message: "O cliente do Supabase fica nos repositories, em route handlers e no proxy.",
};

/**
 * As regras abaixo são a parte de `.claude/rules/` que uma máquina consegue verificar.
 * Se algo aqui falha, a regra foi violada — não desabilite, corrija o código.
 */
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // `.claude/` guarda skills com scripts próprios (.cjs); não são código do app.
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".claude/**"]),

  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "separate-type-imports" },
      ],
      "no-console": ["error", { allow: ["warn", "error"] }],
      "no-restricted-syntax": [
        "error",
        {
          selector: "TSEnumDeclaration",
          message: "Sem enum. Use um objeto `as const` + `type X = typeof X[keyof typeof X]`.",
        },
        {
          selector: "TSQualifiedName[left.name='React'][right.name='FC']",
          message: "Sem React.FC. Declare `export function Component(props: Props)`.",
        },
      ],
    },
  },

  // Camadas: componente → action/service → repository → database. Ver `.claude/rules/architecture.md`.
  {
    files: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
    ignores: ["app/api/**", "app/auth/**"],
    rules: {
      "no-restricted-imports": ["error", { paths: NO_DATABASE_ACCESS, patterns: [NO_SUPABASE_CLIENT] }],
    },
  },
  {
    files: ["actions/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: NO_DATABASE_ACCESS,
          patterns: [
            NO_SUPABASE_CLIENT,
            { group: ["@/repositories/*"], message: "Action chama o service, não o repository." },
          ],
        },
      ],
    },
  },
  {
    files: ["services/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-imports": ["error", { paths: NO_DATABASE_ACCESS }],
    },
  },
]);

export default eslintConfig;
