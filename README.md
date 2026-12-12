# mcgl-timeline

Интерактивный таймлайн истории игрового проекта [Minecraft Galaxy](https://minecraft-galaxy.ru/ru/).

[Демо](https://exi66.github.io/mcgl-timeline/)

## Клавиши

| Клавиши         | Действие                          |
| --------------- | --------------------------------- |
| `Ctrl+K` (`⌘K`) | поиск                             |
| `←` `→`         | предыдущее и следующее событие    |
| `Home` `End`    | главная и последнее событие       |
| `+` `−` `0`     | приблизить, отдалить, вся история |
| `L`             | дорожки                           |
| `D`             | тема                              |

## Как добавить событие

Каждое событие — это файл в [src/content/events](src/content/events). Имя файла станет адресом:
`novoe-sobytie.md` откроется по ссылке `#<group>-novoe-sobytie`.

```md
---
date: 2021-03-15
group: event
url: https://forum.minecraft-galaxy.ru/
media:
  src: images/time/kartinka.jpg
  alt: Что на картинке
  credit: by автор
---

# Новое событие

Описание в Markdown: [ссылки](https://minecraft-galaxy.ru/) и списки.

- первое
- второе
```

- Обязательны `date`, `group` и заголовок `# …`. Имя файла — латиницей, цифрами и дефисом; не меняйте его, оно в ссылке.
- `group` — ключ из [groups.json](src/content/groups.json): там название и цвет дорожки, порядок ключей — порядок
  дорожек. Отдельному событию можно дать свой `color`.
- Периоды на фоне шкалы лежат в `src/content/periods`: вместо `group` у них `end`. Главный слайд — `src/content/title.md`.
- `url` — ссылка «Подробнее». Картинки кладите в `public/images/time/`, вместо картинки можно дать ссылку на YouTube.

`pnpm test` проверит файлы: опечатки в полях, даты, имена и отсутствующие картинки.

## Разработка

```bash
pnpm install
pnpm dev
```
