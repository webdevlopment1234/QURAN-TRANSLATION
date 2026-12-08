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

## Deploy on Render

Push this repo to GitHub, then choose **New → Blueprint** in Render and connect
the repo. [render.yaml](render.yaml) defines a free Node.js Web Service where
Express serves both the Vite build and the API on the same URL.
[Render Blueprints](https://render.com/docs/infrastructure-as-code)

For an existing deployment, use these settings in the Render dashboard. If
your deployment is a Static Site, create a **Web Service** for the app.
[Render Web Services](https://render.com/docs/web-services)

| Setting | Value |
| --- | --- |
| Runtime | Node |
| Root Directory | Leave blank to use the repository root |
| Build Command | `npm ci --include=dev && npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/` |

Set `NODE_VERSION` to `22` and `SKIP_INSTALL_DEPS` to `true` in the service's
environment. Express listens on Render's assigned `PORT`. Render checks `/`
because the public reader can run while MySQL is offline.

The app needs a MySQL database reachable from Render. Use an existing hosted
MySQL database or deploy MySQL as a Render private service in the same workspace
and region. If MySQL is currently on your computer, export and import the
`information` table into the hosted database to carry over existing accounts.
Render Postgres requires a PostgreSQL driver and schema changes. [Deploy MySQL on Render](https://render.com/docs/deploy-mysql)

In the web service's **Environment** tab, set these variables and select
**Save and deploy**. The local `server/.env` is ignored by Git.
[Render environment variables](https://render.com/docs/configure-environment-variables)

| Variable | Value |
| --- | --- |
| `DB_HOST` | MySQL hostname, such as `mysql-foo` for a Render private service. Enter the hostname alone. |
| `DB_PORT` | The MySQL port supplied by the provider, typically `3306`. |
| `DB_USER` | MySQL username. The account needs permission to read and insert rows and create or update the signup table. |
| `DB_PASSWORD` | Password for that MySQL user. |
| `DB_NAME` | Name of the MySQL database provisioned by the provider. |
| `DB_SSL` | Set to `true` when your MySQL provider requires TLS. |
| `DB_SSL_CA` | If the provider supplies a private CA, enter its PEM with literal `\n` between lines. |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID for sign-up. Add your Render site's HTTPS origin to the client's authorized JavaScript origins. |

If the database uses an IP allowlist, add the ranges shown under **Connect →
Outbound** on the Render web service. [Render outbound IP addresses](https://render.com/docs/outbound-ip-addresses)

Open `/health` on the deployed Web Service to verify MySQL. HTTP `200` with
`"database":"connected"` confirms that Express can connect and initialize the
signup table. A `404` or an HTML page points to the service URL or deployment
settings. If `/health` returns `503`, look for `MySQL initialization failed` in
Render's **Logs**. `ECONNREFUSED` or `ETIMEDOUT` points to the hostname, port, or
database network access. `ER_ACCESS_DENIED_ERROR` points to the MySQL credentials
or grants.

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/login` | Checks `{ "name": "…", "email": "…" }` together and returns `404` with `signup_required` for an unmatched pair. |
| POST | `/signup` | Accepts `{ "name": "…", "email": "…", "credential": "…" }` and enrolls the details after verifying the matching Google email. |
| GET | `/health` | Reports whether Express is up and MySQL is connected. |

The React pages are in `src/` and the Express server is in `server/`.

Developed by Syed Ahmed Mohiuddin.
