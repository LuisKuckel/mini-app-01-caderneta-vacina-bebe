# Mini App 01 — Caderneta de Vacina do Bebê (PWA)

Aplicativo web instalável (PWA) para acompanhar a saúde do bebê:

- **Calendário de vacinas** do SUS (0 a 4 anos) com status de cada dose: aplicada, atrasada, próxima ou pendente, e registro de data, local, lote e profissional.
- **Crescimento**: peso, altura e perímetro cefálico com histórico.
- **Consultas e exames**: agenda com próximos compromissos.
- **Documentos**: checklist da certidão, CPF, cartão do SUS e outros.
- **Personalização por link**: `?familia=Silva&cidade=Montes+Claros&cor=rosa` já abre o app com o nome da família, a cidade e a cor escolhida — ideal para demonstração personalizada.
- **Funciona offline** depois da primeira abertura.

Na primeira abertura o app vem com **dados fictícios de demonstração** (Alice e Theo). Na aba Personalizar dá para restaurar a demonstração a qualquer momento.

## Como instalar no celular

1. Abra o link do app no **Chrome (Android)**.
2. Toque no menu **⋮** e em **"Instalar app"** (ou "Adicionar à tela inicial").
3. O ícone aparece na tela inicial e o app abre em tela cheia, como um aplicativo comum.

No iPhone: abra no Safari, toque em **Compartilhar** e em **"Adicionar à Tela de Início"**.

## Onde ficam os dados

Todos os dados ficam **salvos no próprio aparelho** (armazenamento do navegador). Nada é enviado para servidor nenhum. Se trocar de celular ou limpar os dados do navegador, os registros são apagados — anote o essencial também na caderneta de papel.

## Desenvolvimento

```bash
npm install
npm run dev      # ambiente local
npm run build    # gera os ícones PNG e o build de produção em dist/
```

Publicado na Vercel a partir deste repositório. Os ícones PNG são gerados no build a partir de `public/icon.svg`.
