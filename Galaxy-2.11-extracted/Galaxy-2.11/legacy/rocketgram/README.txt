RocketGram — исправленная версия

Структура:
  server.js, package.json, start.bat   - в корне проекта
  public/index.html, app.js, style.css - клиент
  public/stickers/1..5.png             - стикеры (прозрачный фон + белая обводка)

Как обновить: замените server.js, package.json и папку public.
Ваш data.json НЕ трогайте: сервер сам его мигрирует при первом запуске
(пароли захэшируются, аватары в сообщениях удалятся, файл сильно похудеет).
Файл create-rocketgram.ps1 не запускайте — он создаёт старую версию проекта.
