# Site Vetor Digital — Sites · Power BI · Sistemas Web

Site estático (HTML + CSS + JS) com cena 3D em WebGL (Three.js), SEO técnico e Google Analytics 4 com consentimento (LGPD). Não precisa de build: basta publicar a pasta.

## Estrutura

```
index.html                     Página principal (one-page com rolagem 3D)
servicos/criacao-de-sites.html Página de SEO: criação de sites
servicos/power-bi.html         Página de SEO: Power BI
servicos/sistemas-web.html     Página de SEO: sistemas web
politica-de-privacidade.html   LGPD (revisar com jurídico)
404.html                       Página de erro
sitemap.xml · robots.txt · site.webmanifest
assets/css/style.css           Estilos
assets/js/analytics.js         GA4 + Consent Mode v2  ← ID do GA aqui
assets/js/main.js              Menu, animações, abas B2B/B2C, formulário, eventos GA
assets/js/scene.js             Cena 3D de partículas guiada pelo scroll
assets/img/                    Favicon e imagens
```

## Como visualizar localmente

Os módulos JS não rodam abrindo o arquivo direto (`file://`). Use um servidor local:

```bash
npx serve .            # ou
python -m http.server 8080   # se tiver Python instalado
```

Ou use a extensão **Live Server** do VS Code (botão direito no index.html → *Open with Live Server*).

## Checklist antes de publicar

| O que | Onde |
|---|---|
| Nome da empresa (`Vetor Digital`) | Buscar e substituir em todos os arquivos |
| Domínio (`https://www.seudominio.com.br`) | Todos os `.html`, `sitemap.xml`, `robots.txt` |
| ID do GA4 (`G-XXXXXXXXXX`) | `assets/js/analytics.js` (único lugar) |
| WhatsApp (`5500000000000`) e e-mail | Todos os `.html` (inclui `data-whatsapp` do formulário) |
| CNPJ, LinkedIn, Instagram | Rodapés e JSON-LD do `index.html` |
| Verificação do Search Console | Descomentar a `<meta name="google-site-verification">` no `index.html` |
| Imagem de compartilhamento | Criar `assets/img/og-image.jpg` (1200×630) |
| Ícones | Criar `assets/img/apple-touch-icon.png` (180×180) e `assets/img/logo.png` |
| Prazos e textos do FAQ | Conferir se refletem a realidade da empresa |
| Política de privacidade | Revisar com jurídico e preencher o encarregado (DPO) |

**Endereço físico / SEO local:** se a empresa atende uma cidade específica, adicione `address` e `geo` no JSON-LD do `index.html`, cite a cidade nos títulos/descrições e crie o **Perfil da Empresa no Google**.

## Formulário de contato

Por padrão (sem backend) o formulário abre o **WhatsApp** com a mensagem já preenchida.
Para receber por e-mail, crie um formulário no [Formspree](https://formspree.io) (ou similar) e coloque a URL em `data-endpoint` no `<form id="contact-form">`:

```html
<form id="contact-form" ... data-endpoint="https://formspree.io/f/SEU_ID">
```

Há um campo *honeypot* anti-spam e caixa de consentimento LGPD.

## Google Analytics 4 — eventos enviados

| Evento | Quando |
|---|---|
| `generate_lead` | Formulário enviado (parâmetros `service`, `audience` = b2b/b2c) |
| `form_start` | Primeira digitação no formulário |
| `cta_click` | Cliques em botões de orçamento (parâmetro `label`) |
| `contact_whatsapp` / `contact_email` | Cliques em WhatsApp / e-mail |
| `select_content` | Clique em "Saiba mais" de cada serviço |
| `select_audience` | Troca da aba Empresas / Você (B2B × B2C) |
| `section_view` | Cada seção visualizada (`section_id`) |
| `faq_open` | Pergunta do FAQ aberta |
| `page_not_found` | Acesso à página 404 |

No GA4, marque **`generate_lead`** (e, se quiser, `contact_whatsapp`) como **evento-chave** (conversão). Crie dimensões personalizadas para `audience` e `service` para comparar B2B × B2C.

O consentimento começa **negado** (Consent Mode v2) e só é liberado quando o visitante clica em *Aceitar*.

## Cena 3D

Cada `<section>` controla a cena com atributos:

```html
<section data-scene="2" data-x="-1" data-dim="0.4">
```

- `data-scene`: 0 portal · 1 janela de site · 2 gráfico (Power BI) · 3 rede (sistemas) · 4 DNA + espiral de Fibonacci · 5 galáxia
- `data-x`: posição horizontal (-1 = metade esquerda, 0 = centro, 1 = metade direita)
- `data-dim`: opacidade (0 a 1)
- `data-zoom`: mergulho da câmera no portal (0 = longe, 1 = atravessando). No hero → intro é isso que cria o efeito de "entrar" no portal.

Respeita `prefers-reduced-motion`, reduz partículas no celular e cai num fundo em gradiente se o navegador não tiver WebGL. O conteúdo é todo HTML, então o Google indexa tudo normalmente.

## Experiência imersiva

- **Portal 3D** no hero: anel de luz em partículas com horizonte e degraus. Ao rolar, a câmera atravessa o portal e as partículas se reorganizam nos serviços.
- **Cards de vidro** (glassmorphism) no hero: atalhos para os serviços e selo "Diagnóstico gratuito".
- **Luz que segue o cursor** (desktop) e **indicador "Role para explorar"** fixo à esquerda, que some ao rolar.
- **Vídeo de fundo opcional**: há um bloco `<video>` comentado no hero do `index.html`. Gere um vídeo curto (8–15 s, em loop, sem áudio, até ~4 MB), salve em `assets/video/hero.mp4` (+ `.webm` se possível) e um frame em `assets/img/hero-poster.jpg`, e descomente o bloco.

## Hospedagem sugerida

Netlify, Vercel, Cloudflare Pages ou qualquer hospedagem comum (o `404.html` é reconhecido automaticamente pelas três primeiras). Ative HTTPS e redirecione `seudominio.com.br` → `www.seudominio.com.br` (ou o contrário, mantendo igual ao `canonical`).
