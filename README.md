# Namma Angadi

Namma Angadi is a shop application with an Angular storefront and a Spring Boot REST API. The backend uses Spring Data JPA and can connect to the local MySQL database or a PostgreSQL database hosted on Neon.

## Project layout

- `shop/` - Spring Boot backend, Dockerfile, and Docker Compose configuration.
- `shop-frontend/` - Angular storefront.

## Requirements

- Java 21
- Node.js and npm
- Docker Desktop (for the containerized backend and local MySQL)

## Run locally

### Backend and MySQL

From PowerShell:

```powershell
cd shop
```

Create a `.env` file in `shop/` with the values needed by Docker Compose:

```dotenv
DB_PASSWORD=choose-a-local-mysql-password
JWT_SECRET=replace-with-a-long-random-secret
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

Then start the API and database:

```powershell
docker compose up --build
```

The API listens on `http://localhost:8080`. To run the backend directly instead, start a local MySQL server and run `.\mvnw.cmd spring-boot:run` from `shop/`.

### Angular storefront

In another terminal:

```powershell
cd shop-frontend
npm ci
npm start
```

Open `http://localhost:4200`. The development proxy forwards `/api` requests to the backend at `http://localhost:8080`.

To scaffold an Angular component, run `npx ng generate component component-name` from `shop-frontend/`. Run `npx ng generate --help` to see other available schematics.

The production Angular build uses the Render API URL configured in `shop-frontend/src/environments/environment.production.ts`.

## Connect the backend to Neon

Create a PostgreSQL database in Neon and get its connection details from the Neon dashboard. Set the following environment variables for the backend deployment (or in the shell before starting the backend locally):

```text
SPRING_DATASOURCE_URL=jdbc:postgresql://<neon-host>/<database>?sslmode=require
SPRING_DATASOURCE_USERNAME=<neon-user>
SPRING_DATASOURCE_PASSWORD=<neon-password>
```

Use the pooled connection details from Neon if your hosting setup benefits from connection pooling. Keep credentials in deployment secrets or local environment files; never commit them to the repository.

For cross-origin requests from Vercel, set `CORS_ALLOWED_ORIGINS` on the Render service to the exact frontend origin (for example, `https://your-shop.vercel.app`, without a trailing slash). It defaults to `http://localhost:4200` for local development. Comma-separate origins if you need to allow more than one.

The backend includes both MySQL and PostgreSQL JDBC drivers. Without the datasource environment variables, it defaults to local MySQL. For Docker Compose, put the Neon `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD` values in `shop/.env`. The Compose file passes them to the API and falls back to `DB_PASSWORD` for the datasource password. `DB_PASSWORD` is still required by the bundled MySQL container, which Compose starts even when the API is configured to use Neon.

Hibernate is configured with `ddl-auto=update`, so it creates or updates the schema on the selected database at startup. This does not transfer existing data from MySQL to Neon; migrate data separately if needed.

## Build and test

Backend, from `shop/`:

```powershell
.\mvnw.cmd package
.\mvnw.cmd test
```

The backend tests that load the full application context need a reachable database.

Frontend, from `shop-frontend/`:

```powershell
npm run build
npm test
```

See the [Angular CLI documentation](https://angular.dev/tools/cli) for additional commands and reference.
