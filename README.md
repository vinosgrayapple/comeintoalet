<img src="assets/icon.svg" width="64" height="64" alt="">

# comeintoalet

Ритм — семейный дневник посещений туалета. Vue 3, TypeScript, Vite, Tailwind CSS.

```sh
npm ci
npm run dev
```

Проверки: `npm test`, `npm run build`. Проверка production/PWA локально: `npm run build && npm run preview`.

Профили, архив, создание/редактирование/удаление отметок, календарь дня/недели/месяца, фильтры и экспорт JSON. Данные сохраняются только в localStorage текущего браузера: синхронизации между устройствами и восстановления из экспортированной копии пока нет. Очистка данных браузера удаляет историю.

PWA: production-сборка генерирует service worker с версионированным кэшем всех ресурсов. После первого открытия приложение работает без сети. Доступно обновление с подтверждением через баннер. На Android — «Установить» или меню браузера. На iPhone — Safari → Поделиться → На экран «Домой». Режим fullscreen запрашивается через manifest; браузеры без поддержки используют standalone.

GitHub Pages: `.github/workflows/deploy.yml` публикует main через Pages Actions. Все ссылки относительные, поддерживается путь `/comeintoalet/`.
