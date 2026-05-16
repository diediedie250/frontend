# Tutor Match Frontend

## Stack
- Vue 3 (`<script setup>`, Composition API)
- Vue Router 4
- Pinia
- Ant Design Vue 4.x
- Axios (request/response interceptors)

## Env
Copy `.env.example` to `.env`.

For real backend:
- `VITE_BASE_URL=http://127.0.0.1:8000`
- `VITE_USE_MOCK=false`

For local mock only:
- `VITE_USE_MOCK=true`

## Run
1. `cd frontend`
2. `copy .env.example .env`
3. `npm install --ignore-scripts`
4. `npm run dev`

## Core Files
- `src/router/index.js`
- `src/stores/auth.js`
- `src/api/http.js`
- `src/api/modules/*`
- `src/layouts/MainLayout.vue`
