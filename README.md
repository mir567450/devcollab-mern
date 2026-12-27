# DevCollab (MERN)

A MERN port of the original Spring Boot + MySQL + static HTML "DevCollab" platform.
Developers can post projects, browse a feed, like and comment on posts, discover other
developers (with personalised recommendations), send/accept collaboration requests and
chat in real time once a request is accepted.

| Layer    | Before                              | Now                                      |
| -------- | ----------------------------------- | ---------------------------------------- |
| Database | MySQL + JPA/Hibernate               | **MongoDB** + Mongoose                   |
| Backend  | Spring Boot (MVC, Security, STOMP)  | **Express 5** + Socket.IO                |
| Auth     | `HttpSession` cookie                | JWT in an httpOnly cookie                |
| Frontend | 5 static HTML pages + vanilla JS    | **React 18** + React Router + Vite       |
| Uploads  | `uploads/` folder via `MultipartFile` | `uploads/` folder via Multer           |

The original CSS was reused unchanged, so the UI looks the same.

## Prerequisites

- Node.js 18.11+ (20+ recommended)
- MongoDB running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

## Setup

```bash
# 1. install everything (root + server + client)
npm run install:all

# 2. configure the server
cp server/.env.example server/.env
#    then edit server/.env  ->  set JWT_SECRET (and MONGODB_URI if not local)

# 3. run API (http://localhost:5000) and React app (http://localhost:5173) together
npm run dev
```

Open **http://localhost:5173**, create an account and log in.

### Production

```bash
npm run build     # builds client/dist
npm start         # Express serves the API *and* the built React app on :5000
```

Set `NODE_ENV=production` and `COOKIE_SECURE=true` when serving over HTTPS.

## Project structure

```
server/
  src/
    index.js            Express app + static files + SPA fallback
    socket.js           Socket.IO chat (replaces STOMP /ws)
    config/             db.js, upload.js (Multer)
    middleware/auth.js  JWT cookie helpers + requireAuth
    models/             User, Post, Like, Comment, CollaborationRequest, Message
    routes/             auth, posts (+ likes, comments), comments, developers, profile, collaboration, chat
    services/           findAcceptedCollaboration, developers (recommendation data loading)
    utils/              recommender.js (pure scoring logic), postStats.js, serializers.js
  test/                 recommender unit tests (npm test --prefix server)
  uploads/              created automatically (post images, profile/)
client/
  src/
    pages/              AuthPage, HomePage, DevelopersPage, PostPage, ProfilePage, ChatPage
    components/         Navbar, ProtectedRoute
    components/home/    NotificationBell, CreatePostForm, PostCard
    components/social/  CommentSection (add / edit / delete comments)
    components/developers/  DeveloperCard
    hooks/              useNotifications, useLike (optimistic likes), usePageStyles
    context/            AuthContext (current user)
    hooks/              useNotifications, usePageStyles
    styles/             the original CSS files
```

## API (same endpoints as the Spring app)

| Method | Endpoint                              | Notes                                   |
| ------ | ------------------------------------- | --------------------------------------- |
| POST   | `/api/auth/register`                  |                                         |
| POST   | `/api/auth/login`                     | sets the auth cookie                    |
| POST   | `/api/auth/logout`                    |                                         |
| GET    | `/api/auth/me`                        |                                         |
| GET    | `/api/posts`                          | feed, newest first                      |
| POST   | `/api/posts`                          | multipart (`image`), login required    |
| GET    | `/api/posts/my`                       |                                         |
| GET    | `/api/posts/:id`                      |                                         |
| DELETE | `/api/posts/:id`                      | owner only; also removes its likes/comments |
| PUT    | `/api/posts/:id/like`                 | like (idempotent) → `{ liked, likeCount }` |
| DELETE | `/api/posts/:id/like`                 | unlike (idempotent) → `{ liked, likeCount }` |
| GET    | `/api/posts/:id/comments`             | oldest first                            |
| POST   | `/api/posts/:id/comments`             | `{ content }` (max 1000 chars) → `{ comment, commentCount }` |
| PUT    | `/api/comments/:id`                   | `{ content }`, **author only**; sets `editedAt` |
| DELETE | `/api/comments/:id`                   | comment **author or post owner**        |
| GET    | `/api/developers`                     | directory: `q`, `skill`, `sort` (`match`/`newest`/`active`/`popular`), `page`, `limit` |
| GET    | `/api/developers/recommended`         | `limit` (default 6, max 12); login required |
| POST   | `/api/posts/:postId/collaborate`      | `{ message }`                           |
| GET    | `/api/collaboration/received`         |                                         |
| GET    | `/api/collaboration/sent`             |                                         |
| PUT    | `/api/collaboration/:id/accept`       | receiver only                           |
| PUT    | `/api/collaboration/:id/reject`       | receiver only                           |
| GET    | `/api/profile/:userId`                |                                         |
| GET    | `/api/profile/:userId/posts`          |                                         |
| PUT    | `/api/profile/me`                     | multipart (`profileImage`, max 5 MB)   |
| GET    | `/api/chat/:userId`                   | history, accepted collaborators only    |
| PUT    | `/api/chat/:userId/read`              | mark as read                            |

**Socket.IO:** client emits `chat.send` `{ receiverId, content }` (with an ack callback);
server emits `chat.message` to both participants.

## What changed compared to the Spring app

- **IDs** are MongoDB ObjectIds (strings) instead of auto-increment numbers. API field names are unchanged.
- **Routing**: `home.html`, `profile.html?userId=1`, … became `/home`, `/profile/:userId`, `/post/:postId`, `/chat/:userId`.
- **Security fixes made while porting**
  - Public profiles no longer return the user's email.
  - `repoLink` / `githubLink` must be `http(s)` URLs (prevents `javascript:` links).
  - Uploads are limited to JPG/PNG/GIF/WEBP (SVG is not accepted) and stored under random names.
  - Passwords must be at least 6 characters.
  - Deleting a post also deletes its image file.
- **Collaborate button on the post page** now works. In the original it redirected to
  `home.html?collaboratePost=…`, which nothing handled.
- **`/developers`** was linked in the original but the page never existed; it is now a working directory (see below).
- The hero code sample and placeholders now show JavaScript/MERN instead of Java/Spring.

## Likes and comments

- Posts returned by `/api/posts`, `/api/posts/:id` and `/api/profile/:userId/posts` include
  `likeCount`, `commentCount` and `likedByMe`.
- One like per user per post is enforced by a unique index, so double-clicks cannot double count.
  The like button updates instantly and rolls back if the request fails.
- Comments can be edited by their author only (shown as "(edited)") and deleted by their author
  **or by the owner of the post** (so you can moderate your own posts).
  `Ctrl/Cmd + Enter` submits a comment; `Esc` cancels an edit.
- Comments are available in the feed (click **Comment**) and on the post page.

## Developers page and recommendations

`/developers` shows a **Recommended for you** section and a searchable directory
(search by name, username, bio or skill; skill chips; sort; "load more").

Each developer is scored against you (weights add up to 1):

| Weight | Signal | Meaning |
| ------ | ------ | ------- |
| 0.30 | Shared skills | overlap between your tech stack (profile + posts) and theirs |
| 0.18 | They fit your needs | they have skills your posts are "Looking for" |
| 0.17 | You fit their needs | you have skills their posts are "Looking for" |
| 0.12 | Your interests | tech used in posts you liked or commented on |
| 0.10 | Engagement | how many of their posts you interacted with |
| 0.08 | Popularity | likes received on their posts |
| 0.05 | Activity | number of posts |

Skills are normalised (`Node.js`, `nodejs` and `node` are the same skill) and words like
"frontend" or "backend" in *Looking for* expand to common skills. Every card explains itself
("Shares React, Node.js", "Has skills your projects need: Figma"). The **% match** is a ranking
heuristic, not a probability, and only appears when at least one personal signal fired; new users
with no skills yet see popular developers plus a nudge to fill in their profile.
People you already have a pending/accepted collaboration with are left out of the recommendations.

The weights live at the top of `server/src/utils/recommender.js`. Scoring runs in memory over the
1000 most recent users - fine for a community-sized app; cache or precompute if it grows much larger.

## Notes

- Existing MySQL data is **not** migrated; the MongoDB database starts empty. If you migrate users
  yourself, Spring's BCrypt hashes (`$2a$…`) are compatible with `bcryptjs`, so existing passwords keep working.
- The original `application.properties` contained a hard-coded MySQL root password. If that password
  is used anywhere else, rotate it. The MERN version reads all secrets from `server/.env` (git-ignored).
