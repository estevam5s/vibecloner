<p align="center"><img src="docs/marca/logo.svg" width="96" alt="VibeCloner"></p>
<h1 align="center">VibeCloner</h1>
<p align="center">Cole a URL de uma página e receba cópia estática, imagens, fontes, cores, tipografia, animações, vídeo da rolagem e um prompt pronto para o Claude Code.</p>

## Sumário
[O que faz](#o-que-faz) · [Como rodar](#como-rodar) · [Banco e arquivos](#banco-e-arquivos) · [Motor](#motor) · [API](#api) · [Testes](#testes) · [Publicar](#publicar) · [Segurança](#segurança) · [Perguntas](#perguntas)

## O que faz
- **Site** em Next.js: como funciona, conteúdo do pacote, exemplo real, extensão, API, nove documentos em `/legal`.
- **Painel**: nova captura com andamento ao vivo, lista com pastas e favoritas, detalhe em nove abas (fotos, cópia navegável, vídeo, cores, tipografia, seções, arquivos, prompt), biblioteca de cores e fontes, comparação e chaves de API.
- **Administração**: números gerais, pessoas e limite diário, todas as capturas, domínios bloqueados, mensagens, avisos e registro.

## Como rodar
```bash
npm install
cp .env.example .env   # preencha
npm run dev
```
No Mac o motor usa o Chrome instalado. Na VPS usa o Chromium da imagem do Playwright, com a caixa de areia ligada.

## Banco e arquivos
Rode no Postgres do Supabase, nesta ordem: `banco/vibecloner.sql` (tabelas `vc_*`, papel `vibecloner_app`) e `banco/arquivos.sql` (balde particular `vibecloner`, com um usuário que possa mudar o esquema `storage`). Os dois podem ser repetidos.

Para virar administração, depois de criar a conta: `update vc_usuarios set admin=true where email='...';`

## Motor
| Arquivo | Papel |
|---|---|
| `src/motor/capturar.ts` | abre o navegador, rola, grava, fotografa, lê, baixa, monta a cópia, compara e compacta |
| `src/motor/leitor.fonte.js` | código que roda dentro da página, vindo da extensão. Mudou? `npm run leitor` |
| `src/motor/saida.ts` | proxy local: resolve o nome uma vez e só deixa sair para endereço público |
| `src/lib/captura.ts` | reserva a vaga, roda depois da resposta, guarda e limpa |
| `src/lib/plano.ts` | formato do resumo e texto do prompt |

Limites: 235 s por captura, 90 MB de rede, 2 capturas ao mesmo tempo, 8 por dia por conta, 900 MB no total. O pacote vale sete dias.

## API
`POST /api/v1/capturas`, `GET /api/v1/capturas`, `GET /api/v1/capturas/{id}`, `/zip` e `/prompt`, com `Authorization: Bearer`. Exemplos em `/api-docs`.

## Testes
```bash
npm test                                   # rede interna, cores e prompt
npm run motor -- https://site 1440 3       # captura de verdade, sem banco
node testes/fluxo.mjs http://localhost:3000  # ponta a ponta, veja o topo do arquivo
```

## Publicar
VPS: `deploy/deploy.sh`, de uma cópia fora do HD. Compila no Mac e envia só o resultado. Volta: `/opt/vibecloner/subir.sh anterior`. A limpeza diária está em `src/instrumentation.ts`. Prova no ar: `testes/producao.mjs`.

Na primeira vez: `deploy/apparmor` em `/etc/apparmor.d/vibecloner`, `deploy/seccomp.json` e a rota `deploy/zz-vibecloner.yaml`.

## Segurança
- Rede interna barrada no proxy, também em redirecionamento e subrecurso.
- O navegador é descartável e não herda as variáveis com segredo.
- A cópia aberta no painel roda em quadro isolado, sem script.
- Senha com scrypt, sessão em cookie `__Host-`, limite de tentativas no banco.

## Perguntas
**Por que não roda na VPS?** Um navegador por captura ocuparia memória e disco que os outros sistemas usam.



**Dá para capturar página com login?** Não. Para isso existe a extensão do Chrome.
