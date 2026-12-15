# Хмарна база даних Firebase (Cloud Firestore)

Сайт зберігає дані в Cloud Firestore, тому вони не зникають після перезавантаження
і доступні з будь-якого пристрою. Якщо Firebase не налаштовано, сайт працює як раніше,
лише з localStorage браузера.

## Що зберігається

| Шлях у Firestore | Що там |
|---|---|
| `workspaces/{workspaceId}` | джерела, події, несправності, уточнення статусів, збережені звіти |
| `workspaces/{workspaceId}/uploads/{id}` | метадані та витягнутий текст кожного завантаженого файла |
| Firebase Storage `workspaces/{workspaceId}/uploads/{id}/{name}` | оригінальний файл до 50 МБ |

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
3. **Build → Storage → Get started**, створи bucket у тому самому регіоні.
4. Встанови Firebase CLI та з папки проєкту виконай `firebase deploy --only firestore:rules,storage`, щоб опублікувати [`firestore.rules`](../firestore.rules) і [`storage.rules`](../storage.rules). Або скопіюй їх у відповідні вкладки **Rules** в Firebase Console і натисни **Publish**.
5. **Project settings → General → Your apps → Web (`</>`)**, зареєструй застосунок і скопіюй `firebaseConfig`.
6. Заповни змінні з [`.env.example`](../.env.example):
   - локально: скопіювати файл у `.env.local`;
   - на Vercel: **Project → Settings → Environment Variables**, потім **Redeploy**.

Ключі `NEXT_PUBLIC_FIREBASE_*` не є секретом: доступ до даних обмежують правила Firestore та Storage. Для файлів також задай `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`.

## Вхід через Google і GitHub (Firebase Authentication)

- Сайт відкривається лише після входу через Google- або GitHub-акаунт (кнопки «Увійти через Google» і «Увійти через GitHub»).
- Якщо email з GitHub уже має акаунт, створений через Google, після одного входу через Google GitHub прив'язується до нього.
- Вхід зберігається в IndexedDB браузера, тому після оновлення сторінки чи перезапуску браузера
  входити знову не треба, доки користувач сам не натисне «Вийти».
- Профіль користувача (ім'я, email, фото, дата створення і останнього входу) зберігається в `users/{uid}`.
  Правила Firestore дозволяють читати й змінювати його **тільки власнику** (`request.auth.uid == uid`).
- Проєкти, дані проєктів, файли і фото суден доступні лише користувачам, які увійшли через Google.
  Без входу Firestore відмовляє в доступі.
- Знизу в лівому меню показано фото, ім'я та email. Натискання відкриває картку акаунта з кнопкою «Вийти».

| Шлях у Firestore | Хто має доступ |
|---|---|
| `users/{uid}` | лише сам користувач |
| `projects`, `projectPhotos`, `workspaces`, `uploads` | усі, хто увійшов через Google або GitHub |

### Налаштування в консолях (уже зроблено 2026-12-10)

1. Firebase → **Authentication → Sign-in method → Google → Enable**, вказати назву і email підтримки.
2. **Authentication → Settings → Authorised domains**: додати `chengaiassistant.vercel.app`.
3. Google Cloud → **APIs & Services → Credentials → Browser key**: у Website restrictions, крім адреси сайту
   і `localhost:3000`, має бути `https://chengaiassistant-cae37.firebaseapp.com/*` (сторінка входу Firebase).
4. Опублікувати нові правила з [`firestore.rules`](../firestore.rules).

### Вхід з телефона (authDomain = домен сайту)

На робочому сайті службові сторінки входу Firebase (`/__/auth/*`) відкриваються через сам сайт
(переадресація в `next.config.mjs`), інакше телефонні браузери показують «missing initial state».
Для цього адреса `https://chengaiassistant.vercel.app/__/auth/handler` має бути:
- у Google Cloud → APIs & Services → Credentials → **Web client (auto created by Google Service)** → Authorised redirect URIs;
- у GitHub OAuth App → Redirect URIs (поряд з адресою на `firebaseapp.com`).

### GitHub

1. GitHub → **Settings → Developer settings → OAuth Apps → New OAuth App**:
   Homepage URL `https://chengaiassistant.vercel.app`,
   Authorization callback URL `https://chengaiassistant-cae37.firebaseapp.com/__/auth/handler`.
2. Скопіювати **Client ID** і згенерувати **Client secret**.
3. Firebase → **Authentication → Sign-in method → Add new provider → GitHub**, вставити Client ID і Client secret, **Save**.
