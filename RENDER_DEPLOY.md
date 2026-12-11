# Deploy Pulsework on Render

The root `render.yaml` Blueprint creates two Render services:

- `pulsework-frontend`: the Vite frontend as a static site.
- `pulsework-api`: the Express and Socket.IO backend.

## Create the services

1. Push this repository and branch to GitHub.
2. Create a free MongoDB Atlas cluster using the **Free (M0)** tier. It has a 512 MB storage limit and is free forever. Do not choose a paid tier or enter payment details.
3. Copy Atlas's connection string, replacing its username and password placeholders with the database user you created.
4. In Render, choose **New → Blueprint**, connect the `Pulsework` repository, and enter the Atlas URI when Render prompts for `MONGO_URL`.
5. Keep the API on the **Free** plan. After deployment, check the frontend URL Render assigns.

The Blueprint generates the JWT signing secret. The frontend's API and Socket.IO URLs are wired to the backend's Render URL. Keep both Render services on free plans; Render free web services sleep after 15 minutes of inactivity and may take about a minute to wake up.

Optional AI and image-upload features also need `GEMINI_API_KEY` and the three Cloudinary variables added to the API service's environment settings.

The Atlas cluster starts with an empty database. Existing data in your local MongoDB Compass instance is not copied automatically. Render's Free web services and static sites are no-cost within their included usage limits; if limits are reached and you have no payment method, Render suspends service/build activity instead of charging you.
