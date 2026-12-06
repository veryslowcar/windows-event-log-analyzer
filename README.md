# LogSentinel

A Windows Event Log (`.evtx`) analysis workspace for reviewing event activity, severity, and details. Uploads are limited to 100 MB.
**BE PATIENT WITH UPLOADS!!!**

## Planned technology

- **Frontend:** React
- **Backend:** Flask
- **Database:** SQLite
- **Containers:** Docker and Docker Compose
- **CI/CD:** Github Actions
- **Deployment:** Google Cloud Run

## Current status

LogSentinel uploads and summarizes EVTX files, then displays event metrics,
activity over time, severity distribution, and recent records. Users can filter
by Event ID, source, date range, and multiple severity levels; search event
descriptions and messages; and inspect detailed event information.

Uploaded files are stored in a Docker volume, while parsed summaries remain in
the browser session and are lost after refreshing or leaving the page. The
application is public and does not require sign-in. Persistent sessions and
database-backed analysis remain planned work.

## Run the application

Start the frontend and backend with Docker Compose:

```bash
docker compose up --build
```

Open the upload interface at <http://localhost:5173>. The backend health
endpoint is available at <http://localhost:5000/api/health>.


## Deploying to Google Cloud Run

The project has 2 cloud configurations: `cloudbuild-backend.yaml` and `cloudbuild-frontend.yaml`.

1. In Google Cloud, create an Artifact Registry repository for the container
   images.
2. In Cloud Build, create a trigger for each configuration file. Run the
   backend trigger as the FIRST deployment, then the frontend trigger.
3. After setup, the repository will deploy the
   services automatically.

