# TIME·KH Telegram Watch Mini App
## Structure
frontend/index.html — structure only
frontend/assets/css/style.css — design
frontend/assets/js/products.js — edit products here
frontend/assets/js/app.js — cart/checkout
frontend/assets/img/ — photos
backend/src/index.js — Cloudflare Worker order bot
backend/wrangler.toml — Worker config
docs/SELL-TO-CLIENT.md — private, do not deploy
## Run frontend
Open frontend folder in VS Code, Live Server index.html, or: npx serve frontend
## Deploy $0
Frontend folder -> GitHub -> Vercel. Backend -> Cloudflare Worker + KV ORDERS + secrets BOT_TOKEN, ADMIN_CHAT_ID, SHOP_URL. BotFather /newapp + menu button = Vercel URL. Never screenshot token.
