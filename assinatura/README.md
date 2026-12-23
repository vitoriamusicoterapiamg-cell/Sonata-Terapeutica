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
| `app/painel.*` | painel em `/painel` |

## Regras

- 30 dias (mensal), 365 dias (anual) ou sem prazo (Paciente). Vence no fim do dia, horário de Brasília. Renovar soma ao que resta.
- "Criar conta": a pessoa responsável cria a conta com nome, WhatsApp, senha e plano. Gratuito entra na hora, só com os jogos livres.
  Mensal e anual só abrem os jogos pagos quando a Vitória aprova no painel.
  A senha não sai do aparelho: vai uma chave feita dela, guardada embaralhada.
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

## Testar no computador

```
npm install
printf 'PAINEL_LOGIN=teste\nPAINEL_SENHA=uma-senha-so-de-teste\n' > .dev.vars
npm run testar              # regras do servidor, com banco temporário
npm run local               # abre em http://localhost:8787
node testes/telas.cjs       # abre todos os jogos em tela de celular (com o "local" ligado; precisa do Playwright)
```

## Publicar

Na Cloudflare, importe este repositório em Workers, com a pasta raiz `assinatura` e o comando `npx wrangler deploy`.
O banco `BANCO` deve ser criado na primeira publicação. Depois, cadastre os dois segredos em Settings → Variables and Secrets.
Ainda não testado na conta real: confira se `/pago/jogos.js` responde 401 sem código antes de divulgar o endereço.
