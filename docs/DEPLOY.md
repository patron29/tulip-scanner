# Deploying Tulip

One Vercel project serves both halves: the web app as static files and the API
as a function (`api/index.js`). Nothing else needs hosting except the database.

## 1. Database (MongoDB Atlas, free tier)

1. Create a project and an **M0 Free** cluster at <https://www.mongodb.com/atlas>.
2. **Database Access**: add a user with "Read and write to any database". Let
   Atlas generate the password.
3. **Network Access**: allow `0.0.0.0/0`. Vercel has no fixed address, so the
   password is what protects the data.
4. **Connect > Drivers**: copy the connection string, put the password in, and
   add the database name `tulip` after `.mongodb.net/`. That is `MONGODB_URI`.
   Keep it out of git and chat.

## 2. Vercel

The build settings come from `vercel.json`. Set these under **Settings >
Environment Variables**, then redeploy.

| Name | Needed | Value |
| --- | --- | --- |
| `MONGODB_URI` | yes | the Atlas string from step 1 |
| `JWT_SECRET` | yes | a long random value: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `FDC_API_KEY` | for US packaged food | a free key from <https://fdc.nal.usda.gov/api-key-signup> |
| `FRONTEND_URL` | only if another site calls this API | its origin; several with commas between them |
| `GOOGLE_CLIENT_ID`, `VITE_GOOGLE_CLIENT_ID` | for Google sign-in | the same client id in both |
| `APPLE_CLIENT_ID`, `VITE_APPLE_CLIENT_ID` | for Apple sign-in | the same service id in both |

Do not set `VITE_API_URL`: the web app calls `/api` on its own address. Names
that start with `VITE_` are built into the page, so they are public and need a
new build to change.

Changing `JWT_SECRET` signs everybody out. Never set `DEMO_UPGRADES` here: it
gives paid plans away.

## 3. Check it

Open `/api/health` on the live address. `"database":"connected"` means the API
and the database are both fine (the first call after a quiet time can say
`connecting`; load it again). A missing variable is named in the function's
logs.

Then sign up, scan or type a barcode, and reload the page: you should still be
signed in.

## Updating and rolling back

A push to `main` goes live by itself; every pull request gets a preview. Before
merging, every gate in [SKILLS.md](../SKILLS.md) passes and new variables are
set in Vercel.

### Rolling back

In Vercel, open **Deployments**, choose the last good production deployment and
pick **Instant Rollback**. Check it as in step 3, then revert the commit on
`main` too. A rollback does not undo changes to stored data. Afterwards new
pushes do not go live until you undo the rollback or promote a deployment.

## Running the API as a normal server

`npm run start:api` runs the same API on any Node 22+ host and listens on
`PORT` (5001 if empty). With `NODE_ENV=production` it stops at start if
`MONGODB_URI` or `JWT_SECRET` is missing. Behind a proxy or load balancer, set
`TRUST_PROXY` to the number of proxies (usually 1). If the web app is on another address,
set `FRONTEND_URL` on the API and build the web app with `VITE_API_URL` set to
the API address including `/api`.
