# Task Manager Frontend

React frontend for the Task Manager backend in `../backend`.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file if needed:

```bash
VITE_API_BASE_URL=http://127.0.0.1:8000
```

3. Start the frontend:

```bash
npm run dev
```

4. Start the backend from the `backend` folder on port `8000`.

The frontend expects these API routes:

- `GET /tasks`
- `POST /tasks`
- `PUT /tasks/:id`
- `DELETE /tasks/:id`
