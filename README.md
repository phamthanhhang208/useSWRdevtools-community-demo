# swr-devtools-community Demo

This project is a minimal React + Vite demo app for validating and showcasing `swr-devtools-community` with real SWR traffic from JSONPlaceholder.

## Run locally

```bash
npm install
npm run dev
```

Then open the local URL from Vite (typically `http://localhost:5173`).

## Demo scenarios

- **Posts list**: fetches `GET /posts?_limit=5` and renders a simple list.
- **Post details (dynamic key)**: fetches `GET /posts/:id` while navigating between IDs.
- **Mutation example**: triggers `POST /posts` with `useSWRMutation`.
- **Dependent fetch**: loads `GET /users/:id` first, then `GET /posts?userId=:id&_limit=3`.

These scenarios make it easy to inspect cache keys, request states, returned data, and mutation lifecycle from the DevTools panel.

## DevTools usage

The app wires DevTools with:

- `SWRConfig` + `swrDevToolsMiddleware`
- `<SWRDevTools />`

As you interact with the UI, watch DevTools update query/mutation entries in real time.
