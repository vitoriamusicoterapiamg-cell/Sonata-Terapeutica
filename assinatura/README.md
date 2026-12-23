# Site da assinatura

Versão do Sonata Play (aplicativo da marca Sonata Terapêutica) com jogos livres, jogos para assinantes e o painel da Vitória.
Roda na Cloudflare (Workers + banco D1). Não funciona no GitHub Pages, porque precisa de servidor.

## Como se liga ao resto

`montar.mjs` lê o `index.html` da raiz e gera a pasta `publicar/` (que não vai para o repositório):

- `publicar/index.html`: página aberta, só com o código dos jogos livres.
- `publicar/pago/`: os jogos pagos. O servidor confere o código antes de entregar cada arquivo.

Para mudar um jogo, mexa nos arquivos da raiz, como sempre. Para mudar o que é livre, edite `livres.json`.
**Jogo que não está em `livres.json` é pago.**

| Arquivo | O que faz |
|---|---|
| `src/servidor.js` | confere códigos, aparelhos e validade; painel |
| `app/assinatura.*`, `app/tela.html`, `app/cartao.html` | cadeados e tela do código |
| `app/perfis.*` | perfis das crianças, guardados só no aparelho |
| `app/fala.*`, `app/fala-comparar.js`, `app/fala-escuta.js` | atividade "Fale com a Tia Vitória" |
| `app/escrita.*` | atividade "Escreva com a Tia Vitória" |
| `app/painel.*` | painel em `/painel` |

## Regras

- 30 dias (mensal), 365 dias (anual) ou sem prazo (Paciente). Vence no fim do dia, horário de Brasília. Renovar soma ao que resta.
- "Criar conta": a pessoa responsável cria a conta com nome, WhatsApp, senha e plano. Gratuito entra na hora, só com os jogos livres.
  Mensal e anual só abrem os jogos pagos quando a Vitória aprova no painel.
  A senha não sai do aparelho: vai uma chave feita dela, guardada embaralhada.
- Teste grátis (painel): a Vitória cadastra ou aprova com 7 dias e todos os jogos. Vence sozinho, a tela pede a assinatura, e "Assinar" continua na mesma conta.
- Vencimentos (painel): quem vence em 7 dias ou venceu há até 30, com mensagem pronta para WhatsApp e e-mail. A Vitória é quem envia.
  O aplicativo não avisa antes do vencimento, de propósito: quem está com ele na mão é a criança.
- Relatório de uso (painel): tempo, partidas, até o fim ou pela metade e acertos, por conta, guardados por 1 ano. O apelido da criança não é enviado.
- Senha esquecida: "Gerar nova senha" no painel.
- Tela inicial do painel: acessos ativos, próximos vencimentos, pendências, atalhos e uso dos últimos 7 dias.
- 2 aparelhos por código. 5 erros: espera de 15 minutos, contada por rede de internet.
- O servidor guarda só nome e WhatsApp da responsável, código, tipo, validade, situação e aparelhos.
  Nunca enviar dados da criança: apelido, desenho e pontos ficam no `localStorage`.
- `PAINEL_LOGIN` e `PAINEL_SENHA` (12 letras ou mais) são segredos da Cloudflare. Nunca escrever no repositório.
- Não tirar `/pago/*` de `run_worker_first` em `wrangler.jsonc`: isso abriria os jogos pagos.

## Tela inicial

De cima para baixo: perfis, atividades da Tia Vitória, pontos, categorias, assinatura e o cartão dos responsáveis.
Som e modo calmo ficam na engrenagem do canto, que só aparece na tela inicial e é livre para todos.

## Fale com a Tia Vitória (em teste)

- O cartão só aparece abrindo o site com `?fala` no fim do endereço. Para liberar a todos, tire `FALA_TESTE` de `app/fala.js`.
- O aparelho grava até 6 s e manda para `/api/fala`. O servidor pede o texto ao Workers AI (Whisper) e devolve. O áudio não é gravado em lugar nenhum.
- O texto entendido fica só no aparelho, em "Para a pessoa adulta", para medir quanto o reconhecimento acerta.
- Limites por dia: 200 falas por conta e 2.000 no total, para caber na cota gratuita da Cloudflare.
- O que o sistema entendeu vai para `/api/fala/resposta` e aparece só no painel, na aba Fala: por conta e número da criança (Criança 1, Criança 2), sem áudio nem apelido, com no máximo 3 palavras do texto, guardado por 1 ano. A família não vê esse quadro. A aba tem planilha por responsável e resumo para a fono.
- Teste das 100 palavras: botão na aba Fala do painel (`/?fala=100`, em `app/fala-teste.js`). Pede a sessão do painel, tem limite próprio de 400 falas por dia e guarda o resultado só no aparelho.
- O microfone abre sem os filtros de ruído e de eco: eles são feitos para ligação e engolem o começo das palavras. Não religar.
- Palavrões e textos com letras de outras línguas viram "(outra coisa)" no servidor (`proprio`), antes de guardar e antes de mostrar.
- A comparação não avalia articulação. A tela nunca diz "errado", e um adulto pode confirmar a fala.
- As figuras vêm de `app/figuras/` (`gato.png`, `maca.png`, sem acento). A palavra sem arquivo aparece como emoji.
- A voz vem das gravações em `app/voz/` (`gato.mp3`, `gato-devagar.mp3`, `muito-bem.mp3`). O que não tiver arquivo sai na voz do aparelho.

## Escreva com a Tia Vitória

- O cartão aparece para todas as famílias na tela inicial.
- Usa as palavras, as figuras, a voz e a coleção de notas da atividade de fala (`app/fala.js`).
- O tema Animais é livre. Os outros nove são para assinantes: as palavras deles ficam em `app/escrita.pago.js`, entregue em `/pago/escrita.js` só com assinatura ativa.
  As figuras e a voz dos dez temas são públicas, porque a atividade de fala também usa.
- Dois modos: "Monte a palavra" (só as letras da palavra, fora de ordem) e "Escreva o nome" (alfabeto inteiro na tela).
- A tela nunca diz "errado": a letra certa fica no lugar. Depois de duas tentativas a palavra aparece para copiar.
- As respostas vão para `/api/fala/resposta`, só com autorização, e aparecem no painel em "Fala e escrita". Sem apelido, guardadas por 1 ano.

## Testar no computador

```
npm install
printf 'PAINEL_LOGIN=teste\nPAINEL_SENHA=uma-senha-so-de-teste\n' > .dev.vars
npm run testar              # regras do servidor, com banco temporário
npm run local               # abre em http://localhost:8787
node testes/escuta.mjs       # quando o microfone começa e para, com as 100 gravações (usa ffmpeg)
node testes/fala.cjs        # "Fale com a Tia Vitória", com microfone de mentira (com o "local" ligado)
node testes/escrita.cjs     # "Escreva com a Tia Vitória" (com o "local" ligado)
node testes/telas.cjs       # abre todos os jogos em tela de celular (com o "local" ligado; precisa do Playwright)
```

## Publicar

Na Cloudflare, importe este repositório em Workers, com a pasta raiz `assinatura` e o comando `npx wrangler deploy`.
O banco `BANCO` deve ser criado na primeira publicação. Depois, cadastre os dois segredos em Settings → Variables and Secrets.
Nos testes no computador o reconhecimento de voz é falso (`testes/servidor-com-voz-falsa.js`). O de verdade só roda publicado.
Ainda não testado na conta real: confira se `/pago/jogos.js` responde 401 sem código antes de divulgar o endereço.
