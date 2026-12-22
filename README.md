# Navegue 🌐

Navegador web leve, gratuito e reutilizável. **Navegue sem sair do app.**

Um repositório só, um endereço só: o mesmo Navegue entra no OIO Fam, no Cinema do Drive,
no Jarvis e em qualquer outro aplicativo. Atualizou aqui, atualizou em todos.

## O que ele faz

- Barra de endereço: aceita URL ou termo de busca (motor padrão Bing, que abre dentro do app; o Google bloqueia busca dentro de outro aplicativo e abre fora com aviso), com botão **Ir**
- Busca por voz (🎙) nos navegadores que suportam
- Voltar, avançar, recarregar e início, com histórico próprio de navegação
- Abas rápidas: **Buscar**, **Notícias**, **Vídeos** e **Clima**
- Atalhos editáveis (ficam salvos no aparelho): Google, YouTube, WhatsApp Web, GitHub,
  Instagram, Maps, Mercado Livre e Wikipedia
- Atalhos para os apps do Michel: OIO Fam, Cinema do Drive e Jarvis
- Favoritos (⭐) e histórico salvos no aparelho, com botão de apagar
- Instalável como aplicativo (PWA), sem anúncios e sem rastreadores

## Limitação honesta ⚠️

Alguns sites, como **Facebook, Instagram, WhatsApp Web e bancos**, bloqueiam a abertura
dentro de outro aplicativo por segurança (cabeçalhos `X-Frame-Options` / CSP). Nenhum
navegador embutido consegue furar isso, e o Navegue nem tenta: quando o site bloqueia ou
demora demais, ele avisa na tela e oferece o botão **"Abrir no navegador do celular"**.

## Como embutir em outro app

Coloque o endereço publicado do Navegue dentro de um `iframe`:

```html
<iframe src="https://detiillimichel-max.github.io/Navegue-App/"
        style="width:100%;height:100%;border:0"
        allow="geolocation; microphone; camera; fullscreen"></iframe>
```

Para abrir já em um site ou em uma busca, use os parâmetros na URL:

- `?url=https://pt.wikipedia.org` — abre direto nesse endereço
- `?q=previsão do tempo` — abre direto nessa busca

## Como publicar (GitHub Pages)

1. No repositório, toque em **Settings** (Configurações)
2. No menu da esquerda, toque em **Pages**
3. Em **Branch**, escolha **main** e a pasta **/ (root)**
4. Toque em **Save** (Salvar)
5. Espere 1 ou 2 minutos: o endereço aparece no topo da mesma tela

## Estrutura

- `index.html` — a tela
- `style.css` — o visual escuro
- `app.js` — a navegação, atalhos, favoritos e histórico
- `manifest.webmanifest` + `sw.js` + `icon.svg` — instalação como app (PWA)

Sem backend, sem chaves, sem custo. Tudo que o usuário salva fica no aparelho dele
(`localStorage`).
