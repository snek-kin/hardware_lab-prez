# HARDWARE LAB
**Understanding Drivers. Exploring Intel DSA.**
Интерактивная 3D-презентация об Intel Driver & Support Assistant.
Автор: **Ерешеев Алинур, ПИ-2-26**

**Открыть онлайн: [snek-kin.github.io/hardware_lab-prez](https://snek-kin.github.io/hardware_lab-prez/)**

## Как показать
Онлайн: ссылка выше, лучше в Chrome или Edge.
Без интернета: скачайте папку и откройте `presentation/index.html` двойным щелчком. Запуск занимает 3–5 секунд.

| Действие | Управление |
|---|---|
| Вперёд | `→`, пробел, `Enter`, `Page Down`, колесо мыши, кнопка справа внизу |
| Назад | `←`, `Backspace`, `Page Up` |
| Полный экран | `F` или кнопка справа внизу |
| Нужный слайд | цифры `1`–`9`, `Home`, `End`, щелчок по рельсе внизу |
| Повернуть сцену | потянуть мышью; двойной щелчок возвращает камеру |

Запасной вариант: `pdf/Hardware_Lab_Eresheev_Alinur.pdf`, 12 страниц 16:9.
Если на компьютере нет WebGL, презентация сама переключится на готовые снимки сцен. Включить этот режим вручную: добавить `?flat` к адресу.

## Замысел
Одна лаборатория и один длинный оптический стол. Камера летит вдоль него от станции к станции, вместе с ней едет портал со сканером.
Цвета несут смысл: **синий** — команда системы, **бирюзовый** — связь установлена, **янтарный** — сбой (только на третьем слайде).

| № | Слайд | Сцена |
|---|---|---|
| 1 | HARDWARE LAB | открытый компьютер на стенде |
| 2 | THE INVISIBLE CONNECTION | сигнал проходит через блок «Драйвер» и меняет цвет |
| 3 | WHEN COMMUNICATION FAILS | у видеокарты рвётся связь, через 10 секунд восстанавливается |
| 4 | INSIDE THE MACHINE | плата в разборе |
| 5 | MEET INTEL DSA | ноутбук с настоящей страницей программы |
| 6 | HOW IT WORKS | луч сканера проходит над платой |
| 7 | INSIDE THE INTERFACE | дисплей с официальным снимком |
| 8 | FROM DOWNLOAD TO INSTALLATION | луч проходит пять модулей-шагов |
| 9 | ADVANTAGES & LIMITATIONS | граница света — граница возможностей программы |
| 10 | SAFETY FIRST | каждое правило замыкает участок световой завесы |
| 11 | THE RESULT | компьютер разбирается и собирается |
| 12 | UNDERSTAND YOUR HARDWARE. | общий вид лаборатории |

## Папки
- `index.html` — стартовая страница сайта, сразу открывает презентацию
- `presentation/` — готовая презентация: `index.html`, `css`, `js`, `assets` (шрифты и снимки сцен)
- `pdf/` — PDF-версия
- `source/src/` — исходный код: `models` (железо), `world.js` (станции), `show.js` (позы камеры и анимация), `engine.js` (рендер), `material.js` (материалы), `main.js` (навигация)
- `source/tools/` — сборка

Модели построены кодом в реальных миллиметрах: ATX 305 × 244, процессор 45 × 37,5, M.2 22 × 80, память 133,35. Надписи HARDWARE LAB и HL-01…HL-05 на деталях придуманы для этой работы и не означают реальных моделей.

## Как изменить и пересобрать
Тексты лежат в `presentation/index.html`, стили в `presentation/css/styles.css`: правки видны сразу после обновления страницы.
Чтобы обновить снимки и PDF, нужны Node.js 22+, Edge или Chrome:
```
cd source
npm install
node tools/build.mjs
```
Только скрипт: `node tools/bundle.mjs`. Свойства PDF записывает Python с пакетом `pymupdf`; без него этот шаг пропускается.

## Источники (проверено 25.12.2026)
| Что | Где |
|---|---|
| Что такое Intel DSA, системы, браузеры, 3–6 минут | [Intel, 000023000](https://www.intel.com/content/www/us/en/support/articles/000023000/software/software-applications.html) |
| Установка, проверка, разделы панели | [Intel, 000056649](https://www.intel.com/content/www/us/en/support/articles/000056649/software/software-applications.html) |
| Что программа не обновляет | [Intel, 000032252](https://www.intel.com/content/www/us/en/support/articles/000032252/software/software-applications.html) |
| Совет для ноутбуков и готовых ПК | [Intel, 000093522](https://www.intel.com/content/www/us/en/support/articles/000093522/software/software-applications.html) |
| Снимок интерфейса | [Intel, 000056698](https://www.intel.com/content/www/us/en/support/articles/000056698/software/software-applications.html) |
| Версия программы 26.2.0.7, языки | [Intel DSA FAQ](https://www.intel.com/content/www/us/en/support/topics/idsa-faq.html) |
| Страница загрузки | [intel.com/…/detect.html](https://www.intel.com/content/www/us/en/support/detect.html) |
| Драйвер как «переводчик» | [Microsoft, KB 5070538](https://support.microsoft.com/en-us/servicing/os/windows/docs/2025/10/understanding-driver-updates) |
| Что такое драйвер, кто его пишет | [Microsoft Learn](https://learn.microsoft.com/en-us/windows-hardware/drivers/gettingstarted/what-is-a-driver-) |
| Коды 28 и 39 | [Microsoft, коды ошибок](https://support.microsoft.com/en-us/windows/hardware/drivers/error-codes-in-device-manager-in-windows) |
| Драйвер NVMe в Windows | [Microsoft, StorNVMe](https://learn.microsoft.com/en-us/windows-hardware/drivers/storage/nvme-features-supported-by-stornvme) |
| Точка восстановления | [Microsoft, System Restore](https://support.microsoft.com/en-us/windows/experience/backup-recovery/system-restore) |

## Что важно знать
- Снимок на седьмом слайде настоящий, но 2022 года; зелёные стрелки нарисовала Intel. Более нового официального снимка панели найти не удалось.
- Луч сканера на шестом слайде — образ. Настоящая проверка программная.
- На странице загрузки Intel перечислены Windows 7–10, а в справке и FAQ добавлена Windows 11. На слайде указано по справке.
- То, что памяти обычно не нужен отдельный драйвер, — общеизвестная практика; официальной страницы Intel или Microsoft с этой фразой не найдено.

## Лицензии
Three.js 0.188 — MIT, GSAP 3.15 — бесплатная стандартная лицензия: тексты в `presentation/js/LICENSES.txt`. Шрифты Science Gothic и IBM Plex Sans — SIL OFL, тексты лицензий в `presentation/assets/fonts`. Intel, Windows и другие названия принадлежат их владельцам.
