# Deploy Pulsework on Render

The root `render.yaml` Blueprint creates three Render services:

- `pulsework-frontend`: the Vite frontend as a static site.
- `pulsework-api`: the Express and Socket.IO backend.
- `pulsework-mongodb`: a private MongoDB container with a persistent disk.

## Create the services

1. Push this repository and branch to GitHub.
2. In Render, choose **New → Blueprint**, connect the `Pulsework` repository, and deploy the Blueprint.
3. Wait for the MongoDB service and API to become healthy, then check the frontend URL Render assigns.

The Blueprint generates the MongoDB password and JWT signing secret and connects the services over Render's private network. MongoDB needs a paid private service and persistent disk. Review Render's displayed plan and disk charges before confirming creation.

The frontend's API and Socket.IO URLs are wired to the backend's Render URL by the Blueprint. Optional AI and image-upload features also need `GEMINI_API_KEY` and the three Cloudinary variables added to the API service's environment settings.

The MongoDB service starts with an empty database. Existing data in your local MongoDB Compass instance is not copied automatically.
