# LogSentinel

A Windows Event Log (`.evtx`) analysis workspace for reviewing event activity, severity, and details. Uploads are limited to 100 MB.
**BE PATIENT WITH UPLOADS!!!**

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

## Run tests and build the frontend

Install the backend test dependencies and run the backend tests from the
repository root:

```bash
python -m pip install -r backend/requirements-dev.txt
python -m pytest backend/tests
```

Build the frontend:

```bash
cd frontend
npm ci
npm test
npm run build
```

## Deploy to Google Cloud Run

The GitHub Actions workflow at `.github/workflows/ci.yml` deploys on pushes to
`main` after the backend tests, frontend tests, and frontend production build
pass. It reuses `cloudbuild-backend.yaml` and `cloudbuild-frontend.yaml`, deploys
the backend first, checks `/api/health`, then deploys and checks the frontend.

Configure the following GitHub Actions repository secret and variables:

- **Secret:** `GCP_SA_KEY` — the JSON key for the dedicated deployment service
  account. Do not commit the key or print it in workflow logs.
- **Variables:** `GCP_PROJECT_ID`, `GCP_REGION` (`us-central1`),
  `GCP_ARTIFACT_REGISTRY_REPOSITORY` (`windows-event-log-analyzer`),
  `GCP_BACKEND_SERVICE` (`windows-event-log-api`), and
  `GCP_FRONTEND_SERVICE` (`windows-event-log-web`).

Configure IAM for both identities; they may be different service accounts:

- **GitHub deployment service account:** grant `roles/cloudbuild.builds.editor`
  and `roles/serviceusage.serviceUsageConsumer` on the project to submit builds,
  `roles/run.viewer` to read the service URLs for health checks, and
  `roles/logging.viewer` to read the Cloud Build logs streamed by `gcloud`.
  If the project uses a user-managed or Compute Engine default Cloud Build
  execution account, grant `roles/iam.serviceAccountUser` on that account to
  this deployment account so it can submit builds as that identity.
- **Cloud Build execution service account:** grant `roles/artifactregistry.writer`
  on the Artifact Registry repository, `roles/run.admin` for deployment, and
  `roles/iam.serviceAccountUser` on the Cloud Run runtime service account.
  It must also be able to describe the backend Cloud Run service, whose URL the
  frontend build reads. Grant `roles/run.viewer` on the backend unless its
  deployment role already provides that access. The build identity must read the
  staged source archive and write logs: `roles/storage.objectViewer` provides
  source-archive read access, and because both build configs use
  `CLOUD_LOGGING_ONLY`, `roles/logging.logWriter` is required unless equivalent
  permissions are already present.

Before enabling deployments, verify the Cloud Build execution service account
configured for the project and the source-staging bucket used by
`gcloud builds submit` (commonly `<PROJECT_ID>_cloudbuild`). The default build
account and its permissions vary by project. In particular, the Compute Engine
default service account is not automatically granted the legacy Cloud Build
Service Account role. The execution account must be able to read the staged
source archive; `roles/storage.objectViewer` provides that access. The workflow
diagnostic checks the GitHub submitter's bucket metadata and object permissions,
but does not impersonate the build account or prove its effective permissions.
Verify that account's bucket bindings separately in Google Cloud and grant only
the required source-staging access, rather than broad project-wide Storage
roles. Also confirm the bucket can be accessed by Cloud Build. The actual build
account, bucket, and IAM bindings must be checked in Google Cloud; they cannot
be determined from repository files.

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

