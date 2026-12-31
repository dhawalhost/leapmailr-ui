# LeapMailr dashboard

The web dashboard for [LeapMailr](https://github.com/dhawalhost/leapmailr), which sends email through your own providers and switches to a backup when one is down. It is built with Next.js.

## Run it

Start the [LeapMailr API](https://github.com/dhawalhost/leapmailr#run-it) first. Then, with Node.js 20.9 or later:

```bash
npm ci
echo "NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1" > .env.local
npm run dev
```

Open http://localhost:3000.

## Deploy it

`NEXT_PUBLIC_API_URL` is built into the app, so set it when you build:

```bash
docker build --build-arg NEXT_PUBLIC_API_URL=https://api.example.com/api/v1 -t leapmailr-ui .
docker run -p 3000:3000 leapmailr-ui
```

On the API, add this dashboard's address to `ALLOWED_ORIGINS` and set it as `APP_URL`. In production, serve the dashboard and the API over HTTPS on the same parent domain, such as `app.example.com` and `api.example.com`. Browsers don't send the session cookie otherwise.

## Check your changes

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```
