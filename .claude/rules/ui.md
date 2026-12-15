---
paths:
  - "app/**"
  - "components/**"
---

# UI e componentes

O design completo (grid, tamanhos, movimento, gráficos, cores dos dados) está no `CLAUDE.md`, seções "Charts" e "Layout and visual design". Aqui ficam as regras de código.

## Estrutura

- `page.tsx` é fino: `Suspense` + a view. A view e os cards ficam ao lado, na pasta da página.
- Header e dock do celular vivem **uma vez** em `app/layout.tsx`. A página registra a ação de adicionar com `usePageChrome`; a barra do celular é só o menu de páginas (objeto memoizado, ou `null` enquanto carrega). Não desenhe header nem dock dentro de página.
- Um componente, uma responsabilidade. Hook só de interface (`use-*.ts` ao lado do componente). Sem acesso ao Supabase em componente nem em hook.
- A view calcula tudo em **um** `useMemo` e passa por props. Card não lê storage nem relógio ao renderizar.
- Card é `memo`. O que ele recebe tem que ser estável: dado memoizado, `useCallback`, **sem objeto ou função inline**.
- Card novo abaixo da primeira linha vai dentro do bloco `showRest` (primeiro paint do celular). Todo card da página tem `[grid-area:nome]` e o nome entra no `BOARD` de cada tamanho de tela (`lib/board.ts`), nunca `order-*` nem `col-span-*`.
- Formulário e painel pesado carregam sob demanda (`lazy-forms.tsx`). Formulário abre em `Sheet`, não em `<dialog>`, para não cobrir os toasts.
- Mês selecionado só muda pelo seletor do topo da página. Não crie setas, botões "abrir mês" nem mês clicável em outro lugar.
- Configuração nova vai em `app/_settings/settings-panel.tsx`, nunca solta numa página.

## Controles e reuso

- Reutilize `components/ui/*` antes de criar peça nova.
- **Sem controle nativo do navegador**: data = `date-picker.tsx`; lista = `select.tsx`; pergunta antes de algo irreversível = `confirmAction()`, nunca `window.confirm`. O seletor de arquivo é a exceção (nativo, escondido atrás de um botão).
- Formulário: react-hook-form + `zodResolver` + `FormField`. Date picker controlado usa `useController`. Valide no schema, nunca no componente.
- Erro de escrita otimista avisa por toast. Ação irreversível tem desfazer ou confirmação.

## Estilo

- Só tokens: cores são variáveis CSS em `app/globals.css`. Proibido hex, `text-white` e `bg-white` em componente. Texto sobre `bg-ink` é `text-on-ink`; sobre lime, `text-on-lime`.
- Cor nova entra nos **dois** blocos do modo escuro de `globals.css` (`prefers-color-scheme` e `data-theme="dark"`), mantidos em sincronia.
- Cor nunca carrega sozinha o significado: valor escrito, ícone, sinal ou legenda junto.
- Transições usam os tokens de `globals.css`. Respeite `prefers-reduced-motion`.
- Celular primeiro: alvo de toque de 44px, input em 16px (menos faz o iOS dar zoom), nada abaixo de 10px. Confira 1920, 1440, 1100, 390 e 360 px.
- Gráfico é HTML/CSS/SVG feito à mão, sem biblioteca. Leitura por arrastar (`use-scrub.ts`), nunca rolagem horizontal.
- Texto de tela em pt-BR, sentence case. Todo input tem label (`FormField`), erro visível e `aria-*` quando precisar. Ícone-botão tem `aria-label`. Lista usa `id` como `key`, nunca o índice, e trata o estado vazio.
- `dangerouslySetInnerHTML` só com a constante `THEME_INIT_SCRIPT`. Imagem com `next/image`, navegação com `Link`.
