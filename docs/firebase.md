# Хмарна база даних Firebase (Cloud Firestore)

Сайт зберігає дані в Cloud Firestore, тому вони не зникають після перезавантаження
і доступні з будь-якого пристрою. Якщо Firebase не налаштовано, сайт працює як раніше,
лише з localStorage браузера.

## Що зберігається

| Шлях у Firestore | Що там |
|---|---|
| `workspaces/{workspaceId}` | джерела, події, несправності, уточнення статусів, збережені звіти |
| `workspaces/{workspaceId}/uploads/{id}` | завантажені TXT-файли (по одному документу на файл, до 1 МБ) |

- Під час першого запуску з Firebase дані, які вже є в браузері, автоматично переносяться в хмару.
- Зміни з одного пристрою з'являються на інших одразу (підписка `onSnapshot`).
- Firestore кешує дані в IndexedDB, тому при поганому зв'язку на судні сайт працює,
  а зміни відправляються, коли зв'язок з'явиться.
- localStorage залишається резервною копією.
- У меню зліва видно стан: «Синхронізовано з хмарою Firebase», «Дані зберігаються лише в цьому браузері»
  або «Firebase недоступний · збережено локально».

## Як підключити

1. https://console.firebase.google.com → **Add project** (Google Analytics можна вимкнути).
2. **Build → Firestore Database → Create database**, режим **Production**, регіон, наприклад, `eur3 (europe-west)`.
3. Вкладка **Rules**: вставити вміст файлу [`firestore.rules`](../firestore.rules) і натиснути **Publish**.
4. **Project settings → General → Your apps → Web (`</>`)**, зареєструвати застосунок і скопіювати `firebaseConfig`.
5. Заповнити змінні з [`.env.example`](../.env.example):
   - локально: скопіювати файл у `.env.local`;
   - на Vercel: **Project → Settings → Environment Variables**, потім **Redeploy**.

Ключі `NEXT_PUBLIC_FIREBASE_*` не є секретом: доступ до даних обмежують правила Firestore.

## Обмеження прототипу

Входу на сайт поки немає, тому правила дозволяють читати й писати в `workspaces` усім, хто знає
конфігурацію проєкту. Наступний крок: Firebase Authentication і правила лише для екіпажу (питання 3 у `questions.txt`).
