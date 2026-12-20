# Simple Notes App

A full-stack notes application built with Node.js, Express, MongoDB (Mongoose), and vanilla HTML/CSS/JavaScript.

## Features

- Create, view, edit, and delete notes (with confirmation modal before deletion)
- Pin / unpin notes so important notes stay at the top
- Color-code notes with 5 presets: Amber, Mint, Sky, Lavender, and Rose
- Live search by title or content and filter by color
- Keyboard shortcuts:
  - `/` or `Ctrl+K` / `Cmd+K` — focus search
  - `N` — create a new note
  - `Esc` — close active modal or clear search
- Loading skeletons, empty/offline error states, and retry connection button

## Tech Stack

- **Backend:** Node.js, Express 5, Mongoose 9, CORS, dotenv
- **Database:** MongoDB (local or Atlas)
- **Frontend:** HTML5, CSS3, Vanilla JavaScript

## Project Structure

```text
.
├── backend/
│   ├── models/
│   │   └── Note.js          # Mongoose schema for notes
│   ├── routes/
│   │   └── noteRoutes.js    # CRUD API routes (/api/notes)
│   ├── package.json
│   └── server.js            # Express server & MongoDB connection
├── frontend/
│   ├── index.html           # App layout and modals
│   ├── style.css            # Styling and responsive layout
│   └── app.js               # API integration, filtering, shortcuts
└── .gitignore
```

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- A MongoDB database (local MongoDB instance or MongoDB Atlas connection string)

### 1. Configure and Run the Backend

```bash
cd backend
npm install
```

Create a `.env` file inside `backend/`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
```

Start the server:

```bash
# Development (with nodemon)
npm run dev

# Production
npm start
```

The API will run at `http://localhost:5000`.

### 2. Run the Frontend

Open `frontend/index.html` directly in your browser (or serve the `frontend/` folder with a local static server such as VS Code Live Server).

> The frontend connects to `http://localhost:5000/api/notes`. Update `API_URL` in `frontend/app.js` if you change the backend port or host.

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Health check |
| `GET` | `/api/notes` | List all notes (pinned first, then newest) |
| `GET` | `/api/notes/:id` | Get a single note by ID |
| `POST` | `/api/notes` | Create a new note |
| `PUT` | `/api/notes/:id` | Update a note (title, content, color, isPinned) |
| `DELETE` | `/api/notes/:id` | Delete a note |

### Example Request Body (`POST /api/notes`)

```json
{
  "title": "Sprint meeting takeaways",
  "content": "Finalize API endpoints and deploy backend.",
  "color": "#FEF3C7",
  "isPinned": true
}
```
