# Data Plan

## Context provenance
- `Do 01 ao 05 desenvolva completa as demos` (pedido do usuário; esta é a demo individual completa do nº 01, caderneta de vacina do bebê)
- Brief detalhado do agente pai: app em pt-BR, mobile-first com navegação inferior (Início, Vacinas, Crescimento, Consultas, Personalizar), dados fictícios de demonstração sinalizados, persistentes, botão Restaurar demo, sem preço e sem login; múltiplas crianças; calendário vacinal brasileiro oficial pesquisado; crescimento sem diagnóstico; consultas/exames; lembretes e checklist de documentos; copiar resumo p/ pediatra e versão para imprimir; personalização p/ prospecção com parâmetros de URL, link público base opcional (nunca copiar só a cauda), mensagens de abordagem sem preço e botão próximo prospect.

## Tested sources
### Ministério da Saúde — Calendário de Vacinação (oficial)
**Used by**: linha do tempo de vacinas embutida no cliente (calendário estático versionado, com link para a fonte oficial e aviso para confirmar na caderneta oficial/posto)
**Test command**: browser.search `site gov.br calendário nacional vacinação criança febre amarela 9 meses covid 6 meses` + browser.open do resultado 0
**Sample output**: URL oficial https://www.gov.br/saude/pt-br/vacinacao/calendario — Criança 0 a 9 anos: BCG dose única ao nascer; rotavírus 1ª dose 2m (janela 1m15d–11m29d) e 2ª 4m; pneumocócica 20-valente 1ª dose 2m, 10-valente 2ª dose 4m, 20-valente reforço 12m; meningocócica C 3m e 5m; influenza 6m (anual 6m–5a11m29d, 2 doses no 1º ano) e covid-19 6m/7m/9m; febre amarela 9m e reforço 4a; meningocócica ACWY e tríplice viral 12m; SCR 2ª dose, varicela 1ª e hepatite A 15m; DTP 2º reforço e varicela 2ª aos 4a.
**Processing**: itens colapsados na página oficial (hepatite B ao nascer, pentavalente/VIP 2-4-6m, DTP/VIP reforços 15m e VIP 4a) conferidos na fonte secundária abaixo, consistente com o oficial; calendário final 0–4 anos, 32 doses: ao nascer BCG+HepB; 2m Penta1/VIP1/Rotavírus1/Pneumo20-1; 3m MenC1; 4m Penta2/VIP2/Rotavírus2/Pneumo10-2 (transição); 5m MenC2; 6m Penta3/VIP3/Influenza1/Covid1; 7m Influenza2 (1º ano)/Covid2; 9m FebreAmarela1/Covid3; 12m Pneumo20 reforço/MenACWY/SCR1; 15m DTP ref1/VIP ref1/SCR2/Varicela1/HepA; 4a DTP ref2/VIP ref2/Varicela2/FebreAmarela reforço. Datas previstas calculadas da data de nascimento; status aplicada/atrasada/próxima/pendente derivados de hoje.

### Fonte secundária de conferência (tabela 0–24m baseada no PNI)
**Used by**: conferência dos itens colapsados da página oficial
**Test command**: browser.open https://minito.com.br/blog/calendario-vacinas-bebe-sus-pni/
**Sample output**: tabela completa ao nascer–15m + bloco 4 anos (2º reforço DTP/VIP, varicela 2ª, febre amarela reforço); VIP injetável substituiu VOP; MenACWY aos 12m desde jul/2025; transição VPC10→VPC20.
**Processing**: apenas conferência; a referência exibida no app é a página oficial do Ministério da Saúde.

## Long-term data behavior
- **Refresh policy**: sem refresh externo; calendário é referência estática com link oficial e aviso de confirmação. Dados da demo são fictícios, semeados uma vez (post-submit, só se vazio) e restauráveis pelo botão Restaurar demo; datas da demo geradas relativas ao dia da semeadura/restauração para os alertas fazerem sentido.
- **Growth**: crianças, registros de vacina, crescimento, consultas e documentos crescem só por ação do usuário; tudo editável/excluível.
- **Ordering**: vacinas por idade prevista; crescimento e consultas por data.
- **Time semantics**: datas civis (AAAA-MM-DD) sem fuso; idade calculada em anos/meses/dias; status compara data prevista com o dia atual do aparelho.

## Rejected approaches
- **Tried**: confiar só na página oficial aberta
  **Why rejected**: vários itens vêm colapsados na extração; conferência cruzada com tabela secundária consistente resolveu sem inventar doses.
- **Imagery**: sem fotos; identidade por cor, tipografia e ícones desenhados em SVG/CSS — adequado a uma caderneta funcional e leve no celular.
