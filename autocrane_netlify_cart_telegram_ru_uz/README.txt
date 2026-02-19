# Netlify сайт: корзина + заявки в Telegram (RU/UZ)

## Важное ограничение Telegram
Отправлять сообщения в Telegram по username **нельзя напрямую**. Нужен **Telegram Bot** и твой **chat_id**.
Это безопасно: бот шлёт уведомления ТЕБЕ в личку.

## Что сделано
- RU/UZ переключатель
- Карточки товаров → кнопка «В корзину»
- Корзина: можно добавить несколько товаров и менять количество
- Регион → район (туман)
- Отправка заявки в Telegram через Netlify Function: `/.netlify/functions/order`

## Как включить Telegram-уведомления (5 минут)
1) В Telegram открой **@BotFather** → /newbot → создай бота → получи **TOKEN**
2) Напиши своему боту любое сообщение (Start).
3) Узнай chat_id:
   - открой: https://api.telegram.org/bot<TOKEN>/getUpdates
   - найди `chat":{"id":123456789}` → это **CHAT_ID**

4) В Netlify:
   - Site settings → **Environment variables**
   - добавь переменные:
     - `TELEGRAM_BOT_TOKEN` = TOKEN
     - `TELEGRAM_CHAT_ID` = CHAT_ID

Готово. Теперь заявки приходят в Telegram.

## Где менять товары/остаток/фото
/admin → Products (нужен репозиторий для сохранения изменений через Git Gateway).
Если без репо — можно менять `content/site.json` вручную в загрузках/репо.

