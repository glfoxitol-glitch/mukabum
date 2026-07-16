# MuKaBum — Guia de Deploy (pro Hermes)

Site em Next.js 16, pronto pra rodar na VPS Ubuntu (143.20.0.34). Este guia assume
que você está executando os comandos via SSH nessa VPS.

## 1. Instalar Node.js (ainda não está instalado na VPS Ubuntu)

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo bash -
sudo apt-get install -y nodejs
node -v   # confirma que instalou (deve mostrar v22.x)
```

## 2. Subir os arquivos do projeto

Suba a pasta `mukabum-nextjs` inteira (menos `node_modules`, que não vem no pacote)
para algum lugar tipo `/var/www/mukabum`:

```bash
mkdir -p /var/www/mukabum
# copie os arquivos do projeto pra cá (via scp, git, ou como preferir)
cd /var/www/mukabum
```

## 3. Configurar a conexão com o SQL Server

```bash
cp .env.example .env.local
nano .env.local
```

Preenche com os dados reais do banco (já estão documentados no Obsidian do Bruce):

```
DB_SERVER=151.242.25.230
DB_PORT=1433
DB_DATABASE=MuOnline
DB_USER=sa
DB_PASSWORD=<senha real>
DB_ENCRYPT=false
```

**Importante:** a VPS Ubuntu (143.20.0.34) precisa conseguir alcançar a porta 1433
da VPS Windows (151.242.25.230) pela rede. Se der erro de conexão, confirma que o
firewall da VPS Windows libera a porta 1433 pro IP da VPS Ubuntu.

## 3.5 Criar as tabelas novas de Campanhas

A página `/campanhas` agora está conectada ao banco, mas precisa dessas duas
tabelas novas (não existiam no schema mapeado). Roda isso no SQL Server:

```sql
CREATE TABLE mw_campaigns (
  id INT IDENTITY(1,1) PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL,
  goal_value DECIMAL(10,2) NOT NULL,
  start_date DATETIME NOT NULL,
  end_date DATETIME NOT NULL,
  active BIT NOT NULL DEFAULT 1
);

CREATE TABLE mw_campaign_rewards (
  id INT IDENTITY(1,1) PRIMARY KEY,
  campaign_id INT NOT NULL FOREIGN KEY REFERENCES mw_campaigns(id),
  item_name VARCHAR(100) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  sequence INT NOT NULL DEFAULT 0
);

-- Exemplo de uma campanha com 2 recompensas:
INSERT INTO mw_campaigns (title, description, goal_value, start_date, end_date)
VALUES ('Campanha de Julho 01', 'A cada R$10,00 doados, colete as recompensas:', 10, '2026-07-01', '2026-07-31');

INSERT INTO mw_campaign_rewards (campaign_id, item_name, quantity, sequence)
VALUES (1, 'Box of Kundun +1', 1, 0);
```

Enquanto essas tabelas não existirem (ou estiverem vazias), a página mostra os
4 exemplos de demonstração automaticamente — não quebra em nenhum dos dois casos.

## 3.6 Cadastro de conta — ✅ RESOLVIDO

Confirmado com o Hermes em 01/07/2026, testando contra o schema real da MEMB_INFO:

- **Senha em texto puro**, sem hash (confirmado com conta real).
- **Moeda**: `mw_shops.coin` e `mw_market_items.coin` guardam o texto `"Creditos"` direto.
- **INSERT mínimo necessário** (colunas NOT NULL sem valor padrão): `memb___id`,
  `memb__pwd`, `memb_name`, `sno__numb`, `bloc_code`, `ctl1_code` — mais `mail_addr`
  (aceita nulo, mas preenchido). `memb_guid` é IDENTITY (o banco preenche sozinho).
  As outras colunas obrigatórias (`AccountLevel`, `AccountExpireDate`, `Lock`,
  `tfa_enabled`) têm DEFAULT, não precisam ser informadas.
- `sno__numb` está sendo preenchido com o mesmo valor do `memb___id` (padrão
  confirmado pelo Hermes: "geralmente repete o memb___id").

**Pendência pequena**: o campo de WhatsApp continua no formulário (validado), mas
**não está sendo salvo em lugar nenhum** — a coluna `tel_numb` não foi confirmada
como existente na MEMB_INFO real. Se quiser guardar esse dado, decide com o Hermes
onde ele deveria ir (nova coluna, ou tabela separada) e eu conecto.

**Teste recomendado antes de divulgar**: cria uma conta de teste pelo site, tenta
logar com ela direto no client do jogo. Se conseguir entrar, tá tudo certo.


## 4. Instalar dependências e buildar

```bash
npm install
npm run build
```

Se o build passar, você vai ver uma lista com as 13 rotas do site (10 páginas + API de cadastro).

## 5. Rodar o site permanentemente (com PM2)

```bash
sudo npm install -g pm2
pm2 start npm --name "mukabum-site" -- start
pm2 save
pm2 startup    # segue as instruções que ele mostrar na tela, pra iniciar sozinho no boot
```

O site vai responder na porta **3000** internamente (`http://127.0.0.1:3000`).

## 6. Instalar e configurar o Nginx (proxy reverso + domínio)

```bash
sudo apt-get install -y nginx
sudo nano /etc/nginx/sites-available/mukabum
```

Cole isto (troque `mukabum.com` e `www.mukabum.com` se o domínio final for outro):

```nginx
server {
    listen 80;
    server_name mukabum.com www.mukabum.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Ativa o site e reinicia o Nginx:

```bash
sudo ln -s /etc/nginx/sites-available/mukabum /etc/nginx/sites-enabled/
sudo nginx -t   # testa se a config está válida
sudo systemctl reload nginx
```

## 7. HTTPS (certificado grátis via Let's Encrypt)

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d mukabum.com -d www.mukabum.com
```

## 8. Apontar o domínio

No DNS do domínio (onde quer que o `mukabum.com` esteja registrado), aponta o
registro **A** pro IP da VPS Ubuntu: `143.20.0.34`.

---

## 9. Novidades: Comentários, Votos em Guias, Vídeos, Streamers

Essas 4 funcionalidades usam tabelas que já existem no schema mapeado pelo
Hermes (`mw_posts_comments`, `mw_guide_categories`, `mw_guide_votes`, `mw_videos`,
`mw_streamers`) — não precisa criar tabela nova pra elas.

- **Comentários** (`/noticias`): formulário embaixo de cada notícia, grava em
  `mw_posts_comments`.
- **Guias**: categorias na sidebar + botões de 👍/👎 que gravam em `mw_guide_votes`
  e incrementam `mw_guides.up`/`down`. Um voto por IP por guia (bloqueado no
  backend).
- **Vídeos** (`/videos`, página nova): busca de `mw_videos`, embute o player do
  YouTube automaticamente a partir da URL cadastrada.
- **Streamers** (`/streamers`, página nova): lista quem está `online`/`offline`
  em `mw_streamers`. **Atenção**: esse campo `status` só muda se algo atualizar
  ele — a tabela sozinha não sabe se o streamer está ao vivo de verdade. Pra
  isso funcionar automaticamente, alguém (o n8n na VPS Ubuntu seria uma boa
  opção, já que ele já tá nos seus planos) precisa consultar a API da Twitch de
  tempos em tempos e fazer um `UPDATE mw_streamers SET status = ...`. Sem isso,
  o status fica manual (você atualiza direto no banco/painel quando for viver).

## 10. Banner Rotativo (mw_slides) — ✅ RESOLVIDO

Implementado nos dois formatos, o Bruce gostou dos dois e decidiu manter ambos
em posições diferentes na Home, usando a mesma tabela `mw_slides`:

- **Carrossel grande** (logo abaixo do hero): troca de slide automaticamente
  a cada 5s, com setas e bolinhas de navegação.
- **Tira compacta** ("Avisos", mais abaixo na página): rolagem horizontal,
  sem troca automática — o visitante passa o dedo/mouse pra ver mais.

O hero com a arte fixa (dragão/cavaleiro) continua exatamente como estava —
nenhum dos dois formatos substituiu ele.

## 11. Hall da Fama, Patentes, e telas financeiras (modo demonstração)

Usa tabelas que já existem no schema (`mw_records`, `mw_patents`, `mw_packages`,
`mw_exchange_hour_packages`) — nada novo pra criar no banco.

- **`/hall-da-fama`** e **`/patentes`**: só exibição, dados reais assim que
  conectar. Sem risco nenhum, pode divulgar já.
- **`/cambio`**, **`/resgate`**: telas prontas mas ainda em **modo
  demonstração** — mostram os preços/pacotes reais do banco, mas o botão de
  trocar/resgatar não processa pagamento de verdade ainda. Aparece um
  aviso amarelo/vermelho explicando isso pro visitante.
- **`/pacotes`**: ✅ conectado ao Mercado Pago de verdade (PIX) — ver seção 15.

- **"Erro ao conectar no SQL Server" nos logs do PM2** (`pm2 logs mukabum-site`):
  o site continua funcionando normalmente mesmo assim — ele usa dados de exemplo
  como fallback automático. Corrija o `.env.local` (senha, IP, firewall) e reinicie
  com `pm2 restart mukabum-site`.
- **Página em branco / erro 502 no navegador**: confirma que `pm2 status` mostra o
  processo "online", e que `curl http://127.0.0.1:3000` responde algo na própria VPS.

## 12. Web Shop, Mercado, Eventos e Sorteios (Parte 3/4)

Usa tabelas que já existiam no schema — nada novo pra criar no banco.

**🟢 Reais, sem risco:**
- **`/eventos`**: agenda de eventos vinda de `mw_events` (o campo `times` é um
  JSON com os horários — se der erro de parse, confirma com o Hermes o formato
  exato que tá salvo lá).
- **`/enquetes`**: votação com um voto por IP, igual ao sistema de voto dos guias.
- **Categorias na Loja de Itens**: filtro visual adicionado, ainda não filtra
  de verdade os itens (só mostra as categorias) — se quiser que clicar numa
  categoria filtre a lista, é rápido de adicionar depois.

**🟡 Modo demonstração** (dinheiro real ou negociação sensível entre jogadores):
- **`/mercado-direto`**: venda item-a-item entre jogadores específicos.
- **`/mercado-contas`**: venda de conta inteira por PIX — aviso deixa claro que
  o contato acontece fora do site (Discord/WhatsApp), o site só lista.
- **`/lootbox`**: abrir caixa surpresa — a lógica de sorteio (weighted random
  pelas raridades em `mw_lootboxes_rarities`) ainda não foi implementada, só
  a vitrine das caixas disponíveis.
- **`/sorteios`**: compra de números de rifa — mostra progresso real (números
  vendidos/total), mas a compra em si é demonstração.

- **"Erro ao conectar no SQL Server" nos logs do PM2** (`pm2 logs mukabum-site`):
  o site continua funcionando normalmente mesmo assim — ele usa dados de exemplo
  como fallback automático. Corrija o `.env.local` (senha, IP, firewall) e reinicie
  com `pm2 restart mukabum-site`.
- **Página em branco / erro 502 no navegador**: confirma que `pm2 status` mostra o
  processo "online", e que `curl http://127.0.0.1:3000` responde algo na própria VPS.

## 13. Sistema de Login — ✅ NOVO

Implementado do zero, usando cookie assinado (sem tabela de sessão no banco).

- **Antes de ativar**, defina `SESSION_SECRET` no `.env.local` com uma string
  aleatória longa (tem instrução de como gerar uma no `.env.example`).
- Login compara a senha direto (texto puro, igual ao cadastro) contra `MEMB_INFO`.
- Cookie dura 7 dias, é `httpOnly` (JS do navegador não consegue ler) e assinado
  com HMAC-SHA256 (não dá pra falsificar sem saber o `SESSION_SECRET`).
- O menu agora mostra "Entrar" ou o nome da conta + "Sair" dependendo da sessão.

**Efeito colateral importante**: como toda página agora verifica a sessão (via
cookies), o Next.js deixou de conseguir gerar as páginas como HTML estático —
todas viraram "dinâmicas" (renderizadas a cada visita). Isso é normal pra um
site com login, só significa que cada acesso bate no banco de novo. Se o
servidor engasgar com tráfego alto, isso é o primeiro lugar pra otimizar depois
(cache de sessão, Redis, etc. — não é urgente agora).

## 14. Páginas novas (Parte 4/4)

Usa tabelas que já existiam — nada novo pra criar no banco.

**🟢 Públicas (sem login):**
- **`/bugs`**: Bug Tracker — qualquer um reporta, sem precisar estar logado
  (mas se estiver, o nome da conta é salvo no bug).
- **`/itens`**: catálogo pesquisável de todos os itens do jogo (`mw_items`).
- **`/conquistas`**: lista pública de conquistas disponíveis.

**🟡 Modo demonstração:**
- **`/leilao`**: lances visíveis, dar lance ainda não conectado.
- **`/workshop`**: regras de modificação de item visíveis, aplicar ainda não conectado.

**🔒 Precisam estar logado** (redirecionam pra `/login` se não estiver):
- **`/minha-conta`**: painel central.
- **`/minha-conta/mensagens`**: mensagens recebidas da administração.
- **`/minha-conta/tickets`**: histórico de tickets + botão de abrir novo.
- **`/minha-conta/indicacao`**: link de indicação pessoal + progresso nas metas.
- **`/minha-conta/conquistas`**: progresso pessoal (desbloqueadas vs bloqueadas).

**Não incluído (de propósito):** Admin (`mw_users`, `mw_config`) — isso é o
painel administrativo interno do Morpheus, não faz parte do site público.
Gerenciar isso continua sendo direto no banco ou no painel admin existente.

- **"Erro ao conectar no SQL Server" nos logs do PM2** (`pm2 logs mukabum-site`):
  o site continua funcionando normalmente mesmo assim — ele usa dados de exemplo
  como fallback automático. Corrija o `.env.local` (senha, IP, firewall) e reinicie
  com `pm2 restart mukabum-site`.
- **Página em branco / erro 502 no navegador**: confirma que `pm2 status` mostra o
  processo "online", e que `curl http://127.0.0.1:3000` responde algo na própria VPS.

## 15. Pagamento real via PIX (Mercado Pago) — ✅ NOVO

`/pacotes` agora processa pagamento de verdade: gera um PIX (QR code + código
copia-e-cola) via Mercado Pago, e confirma automaticamente via webhook.

**Passos pra ativar em produção:**

1. Rodar `npm install` na VPS (adicionei `mercadopago` no `package.json`, mas
   não consigo instalar remotamente — precisa rodar manual).
2. Conferir que `.env.local` tem `MP_ACCESS_TOKEN`, `MP_PUBLIC_KEY` e
   `SITE_URL` (já preenchi com as credenciais que você me passou).
3. Rodar o SQL abaixo no SQL Server (tabelas novas, não existiam no schema
   mapeado):

```sql
CREATE TABLE mw_pedidos (
  id INT IDENTITY PRIMARY KEY,
  account VARCHAR(10) NOT NULL,
  package_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending/paid/expired/failed
  mp_payment_id VARCHAR(100),
  pix_code VARCHAR(MAX),
  pix_qrcode VARCHAR(MAX),
  expires_at DATETIME,
  created_at DATETIME NOT NULL DEFAULT GETDATE(),
  paid_at DATETIME,
  delivered BIT NOT NULL DEFAULT 0
);

-- Registra o status de VIP do lado do site. O GameServer/emulador precisa
-- ser configurado para ler esta tabela e aplicar o benefício de verdade
-- (taxa de sucesso, reset no local etc.) — sem isso, é só um registro,
-- não afeta o jogo sozinho.
CREATE TABLE mw_vip (
  account VARCHAR(10) NOT NULL PRIMARY KEY,
  vip_until DATETIME NOT NULL
);
```

4. No painel do Mercado Pago, configurar a URL de webhook apontando pra
   `SITE_URL` + `/api/pagamento/webhook` (ex: `http://143.20.0.34:3000/api/pagamento/webhook`).
5. Reiniciar o site: `pm2 restart mukabum-site`.

**Entrega automática — o que funciona e o que não funciona:**

- Pacotes com `vipdays` preenchido (ex: "VIP Kabum 7 dias"): entrega
  **automática**, grava em `mw_vip` assim que o pagamento é aprovado.
- Pacotes sem `vipdays` (ex: "Pacote 500 Créditos"): a tabela `mw_packages`
  não tem uma coluna dizendo *quantos* créditos cada pacote dá, então não dá
  pra entregar automaticamente sem arriscar um valor errado. Esses pedidos
  ficam marcados como pagos (`status = 'paid'`) mas `delivered = 0` — alguém
  precisa creditar manualmente até decidirmos onde guardar essa quantidade
  (nova coluna em `mw_packages`, por exemplo `credit_amount` + `credit_coin`).
  Fica pra você e o Hermes decidirem antes de divulgar pacotes desse tipo.
- A conta usada na entrega é sempre a da sessão logada (cookie assinado), não
  um valor mandado pelo navegador — isso evita que alguém credite a conta de
  outra pessoa só trocando um parâmetro na requisição.

## O que fazer se der erro

- **"Erro ao conectar no SQL Server" nos logs do PM2** (`pm2 logs mukabum-site`):
  o site continua funcionando normalmente mesmo assim — ele usa dados de exemplo
  como fallback automático. Corrija o `.env.local` (senha, IP, firewall) e reinicie
  com `pm2 restart mukabum-site`.
- **Página em branco / erro 502 no navegador**: confirma que `pm2 status` mostra o
  processo "online", e que `curl http://127.0.0.1:3000` responde algo na própria VPS.

## Estrutura do projeto (resumo)

```
app/
  layout.tsx          → layout raiz (fontes, criatura, textura de fundo)
  page.tsx             → Home
  rankings/page.tsx     → Rankings (dados reais: Character, RankingKingPlayer/Guild)
  marketplace/page.tsx  → Marketplace (dados reais: mw_market_items)
  loja/page.tsx          → Loja de Itens (dados reais: mw_shops, mw_shop_items)
  noticias/page.tsx      → Notícias (dados reais: mw_posts)
  guias/page.tsx          → Guias (dados reais: mw_guides)
  campanhas/page.tsx       → Campanhas (dados reais: mw_campaigns — ver seção 3.5)
  informacoes/               → Informações do servidor (estático por enquanto)
  downloads/                  → Downloads (estático)
  cadastro/                    → Formulário de cadastro (conectado — ver seção 3.6)
  api/register/route.ts         → cria contas de verdade na MEMB_INFO
  components/                    → Nav, Footer, Frame (moldura), DragonFamiliar, Embers, RegisterForm
  globals.css                     → todo o sistema visual (cores, fontes, molduras)
lib/
  db.ts        → conexão com o SQL Server (pool de conexão)
  data.ts       → todas as queries reais + dados de fallback
public/images/hero-art.png → arte do hero
```
