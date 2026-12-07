# LogSentinel

A Windows Event Log (`.evtx`) analysis workspace for reviewing event activity, severity, and details. Uploads are limited to 100 MB.

[Access LogSentinel](https://windows-event-log-web-970856322553.us-central1.run.app/)

Note: Please be patient when uploading files as processing will take some time.

## Features

- Upload and summarize EVTX log files.
- View event metrics, activity over time, severity distribution, and recent
  events.
- Filter events by Event ID, source, date range, and one or more severity
  levels.
- Search event descriptions and messages by keyword.
- Select an event to inspect its timestamp, source, severity, Event ID, and
  message.
- Clear filters to return to the full event list.

## Technology

- **Frontend:** React and Vite 
- **Backend:** Flask 
- **Containers:** Docker and Docker Compose
- **CI/CD:** Github Actions
- **Deployment:** Google Cloud Run, deployed with Google Cloud Build

## Run Locally

Make sure Docker is installed and running.

```bash
git clone https://github.com/veryslowcar/windows-event-log-analyzer.git
cd windows-event-log-analyzer
docker compose up --build
```

Access the application at https://localhost:5173.

## Deploy to Google Cloud Run

The GitHub Actions workflow at `.github/workflows/ci.yml` deploys on pushes to
`main` after the backend tests, frontend tests, and frontend production build
pass. The GitHub-hosted runner builds the backend and frontend images from their
existing Dockerfiles, pushes them directly to Artifact Registry with the commit
SHA as the image tag, and deploys them to Cloud Run. It deploys and health-checks
the backend before building and deploying the frontend, then verifies the
frontend. The frontend receives the backend URL through `API_PROXY_TARGET`.
This workflow does not use Cloud Build or a Cloud Storage source-staging bucket.
`cloudbuild-backend.yaml` and `cloudbuild-frontend.yaml` remain available for
manual Cloud Build deployments.

Configure the following GitHub Actions repository secret and variables:

- **Secret:** `GCP_SA_KEY` — the JSON key for the dedicated deployment service
  account. Do not commit the key or print it in workflow logs.
- **Variables:** `GCP_PROJECT_ID`, `GCP_REGION` (`us-central1`),
  `GCP_ARTIFACT_REGISTRY_REPOSITORY` (`windows-event-log-analyzer`),
  `GCP_BACKEND_SERVICE` (`windows-event-log-api`), and
  `GCP_FRONTEND_SERVICE` (`windows-event-log-web`).

Grant the GitHub deployment service account:

- `roles/artifactregistry.writer` on the Artifact Registry repository, to push
  the two images.
- `roles/run.admin` on the backend and frontend Cloud Run services. The workflow
  deploys new revisions and retains `--allow-unauthenticated`, which updates
  each service's invoker policy. Scope this role to those services rather than
  the whole project where possible.
- `roles/iam.serviceAccountUser` on the runtime service account used by each
  Cloud Run service, so the deployer can attach that identity.

The existing `roles/serviceusage.serviceUsageConsumer` can remain on the project.
The deployment workflow no longer needs `roles/cloudbuild.builds.editor`,
Cloud Build execution-account permissions, Cloud Storage staging-bucket access,
or Cloud Build log access. Because the Artifact Registry repository and Cloud
Run services are in the same project, Cloud Run's normal same-project image
access applies; if they are moved to different projects, grant
`roles/artifactregistry.reader` to the Cloud Run service agent in the repository
project.

Before enabling this workflow, ensure any existing automatic Cloud Build
triggers on `main` that deploy these services are disabled or manual-only, so
they do not race with or duplicate the GitHub Actions deployment.

## Use the application

1. Upload an EVTX file of 100 MB or less.
2. Review the dashboard summary, activity chart, severity distribution, and
   recent events.
3. Use the Event ID, source, date range, severity, or keyword controls to
   narrow the event list. Keyword search can be used alongside severity
   filters.
4. Select an event in the table to view its details.
5. Clear the filters to display all events again.

