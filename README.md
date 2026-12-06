# Quran Tarjuma

Browse all 114 Surahs and 30 Juz in the app. The reader shows each Arabic ayah
with Fateh Muhammad Jalandhari's Urdu translation and a generated Roman Urdu
rendering of that translation. [Roman Urdu sources](public/roman-urdu-notice.txt)

The Quran dashboard is public. Choose **Login** or **Sign up** from the home
page. The form checks the name and email together in MySQL. During sign-up,
Google verifies the email and the server saves it with the name on the form.

## Stack

- React and React Router for the frontend, with Tailwind CSS and Vite
- Node.js and Express for the API and production hosting
- MySQL with the `mysql2` driver for signup storage
- [Al Quran Cloud](https://alquran.cloud/api) for the Arabic and Urdu texts

## Local setup

Install Node.js 22.12 or later and start MySQL. From the project root, install
the dependencies for both the frontend and backend.

```sh
npm install
```

Copy [server/.env.example](server/.env.example) to `server/.env` and enter your
MySQL connection settings. The server creates the `details` database and
`information` table when they are missing, using the configured MySQL account.
On an existing setup, the server adds missing `id` and `created_at` columns to
the signup table and retains existing rows.

### Google sign-up

Create a Web application OAuth client in Google Auth Platform and copy its
public client ID into `GOOGLE_CLIENT_ID` in `server/.env`. For local development,
authorize `http://localhost` and the exact origin shown by Vite, such as
`http://localhost:5174`. For a production preview, authorize the Express URL,
such as `http://localhost:3000`. Restart Express after setting the client ID.
[Google Identity Services setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)

### Development

```sh
npm run dev
```

Open the Vite URL shown in the terminal, usually `http://localhost:5173`. The
same command starts Express and proxies login, signup, and health requests to it.
In PowerShell, use `npm.cmd run dev` if the shell blocks `npm.ps1`.

### Production build

```sh
npm run build
npm start
```

Open `http://localhost:3000` or use the `PORT` configured in `server/.env`.
Express serves the React build from `dist/`. Existing `.html` links redirect to
their React routes, including Surah links with an `n` query parameter. You can
link directly to a surah with `/surah?n=2` or a juz with `/juz?n=30`.

Previously opened Surahs and Juz are cached for the current browser tab. Older
Al-Baqarah preview links still show the two bundled ayahs and link to the full
Surah in the reader.

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/login` | Checks `{ "name": "…", "email": "…" }` together and returns `404` with `signup_required` for an unmatched pair. |
| POST | `/signup` | Accepts `{ "name": "…", "email": "…", "credential": "…" }` and enrolls the details after verifying the matching Google email. |
| GET | `/health` | Reports whether Express is up and MySQL is connected. |

The React pages are in `src/` and the Express server is in `server/`.

Developed by Syed Ahmed Mohiuddin.
