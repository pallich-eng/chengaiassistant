# Приватне збереження даних

Сайт зберігає дані в Cloud Firestore, тому вони не зникають після перезавантаження
і доступні з будь-якого пристрою. Якщо Firebase не налаштовано, сайт працює як раніше,
лише з localStorage браузера.

## Що зберігається

| Шлях у Firestore | Що там |
|---|---|
| `users/{uid}/projects/{projectId}` | проєкти користувача |
| `users/{uid}/workspaces/{projectId}` | джерела, події, несправності, уточнення статусів, збережені звіти |
| `users/{uid}/workspaces/{projectId}/uploads/{id}` | метадані та витягнутий текст кожного завантаженого файла |
| Приватний Vercel Blob, шлях починається з `users/{uid}/...` | оригінальний файл до 50 МБ |
| `users/{uid}/projectPhotos/{projectId}` | фото проєкту |

- Під час першого запуску з Firebase дані, які вже є в браузері, автоматично переносяться в хмару.
- Дані бачить лише той самий обліковий запис; зміни з його інших пристроїв з'являються одразу (`onSnapshot`).
- Firestore кешує дані в IndexedDB, тому при поганому зв'язку на судні сайт працює,
  а зміни відправляються, коли зв'язок з'явиться.
- localStorage залишається резервною копією.
- У меню зліва видно стан: «Синхронізовано з хмарою Firebase», «Дані зберігаються лише в цьому браузері»
  або «Firebase недоступний · збережено локально».

## Як підключити

1. https://console.firebase.google.com → **Add project** (Google Analytics можна вимкнути).
2. **Build → Firestore Database → Create database**, режим **Production**, регіон, наприклад, `eur3 (europe-west)`.
3. У Vercel створи Blob Store з доступом **Private** у потрібному регіоні та підключи до проєкту. Vercel додасть серверний `BLOB_READ_WRITE_TOKEN`; не додавай його до `NEXT_PUBLIC_*` змінних.
4. Встанови Firebase CLI та з папки проєкту виконай `firebase deploy --only firestore:rules,storage`, щоб опублікувати [`firestore.rules`](../firestore.rules) і [`storage.rules`](../storage.rules). Нові правила обмежують дані акаунтом користувача та закривають старі спільні шляхи Firebase Storage. Або опублікуй правила вручну у Firebase Console.
5. **Project settings → General → Your apps → Web (`</>`)**, зареєструй застосунок і скопіюй `firebaseConfig`.
6. Заповни змінні з [`.env.example`](../.env.example):
   - локально: скопіювати файл у `.env.local`;
   - на Vercel: **Project → Settings → Environment Variables**, потім **Redeploy**.

Ключі `NEXT_PUBLIC_FIREBASE_*` не є секретом. Не відкривай Blob store публічно та не виводь `BLOB_READ_WRITE_TOKEN` у браузерний код чи журнали.

## Вхід через Google і GitHub (Firebase Authentication)

- Сайт відкривається лише після входу через Google- або GitHub-акаунт (кнопки «Увійти через Google» і «Увійти через GitHub»).
- Якщо email з GitHub уже має акаунт, створений через Google, після одного входу через Google GitHub прив'язується до нього.
- Вхід зберігається в IndexedDB браузера, тому після оновлення сторінки чи перезапуску браузера
  входити знову не треба, доки користувач сам не натисне «Вийти».
- Профіль користувача (ім'я, email, фото, дата створення і останнього входу) зберігається в `users/{uid}`.
  Правила Firestore дозволяють читати й змінювати його **тільки власнику** (`request.auth.uid == uid`).
- Проєкти, дані, файли й фото доступні лише власнику акаунта, з якого їх збережено.
  Інші Google- або GitHub-користувачі не можуть читати ці дані.
- Знизу в лівому меню показано фото, ім'я та email. Натискання відкриває картку акаунта з кнопкою «Вийти».

| Шлях у Firestore | Хто має доступ |
|---|---|
| `users/{uid}` і його підколекції | лише цей користувач |
| Приватні файли у Vercel Blob | лише після серверної перевірки входу та шляху власника |

### Налаштування в консолях (уже зроблено 2026-12-10)

1. Firebase → **Authentication → Sign-in method → Google → Enable**, вказати назву і email підтримки.
2. **Authentication → Settings → Authorised domains**: додати `chengaiassistant.vercel.app`.
3. Google Cloud → **APIs & Services → Credentials → Browser key**: у Website restrictions, крім адреси сайту
   і `localhost:3000`, має бути `https://chengaiassistant-cae37.firebaseapp.com/*` (сторінка входу Firebase).
4. Опублікувати нові правила з [`firestore.rules`](../firestore.rules) та [`storage.rules`](../storage.rules).

Після публікації правил спільні старі шляхи Firestore закриті. Дані з локальної копії цього браузера переносяться у приватний простір користувача під час синхронізації. Старі хмарні записи автоматично не переносяться, оскільки в них немає надійного власника.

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

## Доступ лише для підтверджених користувачів

1. Людина входить через Google або GitHub. Сайт створює `accessRequests/{uid}` зі статусом `pending`
   і показує екран «Очікує підтвердження». Даних сайту вона не бачить (це перевіряють правила Firestore).
2. Сервер (`/api/access-request`) надсилає адміністратору лист через Resend з кнопками **Approve** / **Reject**
   (`/api/access-decision`: сторінка підтвердження, потім рішення записується з сервісним ключем).
3. Адміністратор відкриває **Запити на доступ** (`/access`) і натискає **Підтвердити** або **Відхилити**.
   Підтвердженому сайт відкривається сам. Доступ можна забрати кнопкою **Забрати доступ**.

| Шлях у Firestore | Хто має доступ |
|---|---|
| `admins/{email}` | читає лише сам адміністратор (перевірка «чи я адмін»); змінюється тільки в консолі |
| `accessRequests/{uid}` | користувач створює свій запит (`pending`) і читає його; адміністратор читає всі й змінює статус |
| `users/{uid}/projects/{id}`, `projectPhotos/{id}`, `workspaces/{id}` та їхні файли | лише підтверджений власник акаунта |
| Приватні файли Vercel Blob | лише після перевірки входу, схвалення та UID власника |

### Налаштування

1. Firestore → **Data → Start collection** `admins`, Document ID = email адміністратора (малими літерами),
   поле можна будь-яке (наприклад `role: "owner"`). Email має бути підтвердженим (вхід через Google).
2. Опублікувати нові правила з [`firestore.rules`](../firestore.rules).
3. Лист адміністратору: зареєструватися на https://resend.com **тим самим email**, на який мають приходити
   листи, створити API key і додати у Vercel (Production + Preview) змінні `RESEND_API_KEY` і
   `ACCESS_ADMIN_EMAIL`, потім **Redeploy**. Без них запити все одно видно на сторінці `/access`.
4. Кнопки в листі: Firebase → **Project settings → Service accounts → Generate new private key**.
   Весь вміст JSON-файлу вставити у Vercel змінною `FIREBASE_SERVICE_ACCOUNT` (Production, тип Sensitive),
   **Redeploy**. Це секрет із повними правами на базу: не пересилати і не зберігати в репозиторії.
   Без нього лист приходить, але лише з посиланням на сторінку `/access`.
