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

The repository includes `cloudbuild-backend.yaml` and
`cloudbuild-frontend.yaml`.

1. Create an Artifact Registry repository for the container images.
2. In Cloud Build, create a trigger for each configuration file using the
   `main` branch.
3. Run the backend trigger first and verify that the backend is healthy.
4. Run the frontend trigger.
5. Open the frontend service URL in Google Cloud Run.

## Use the application

1. Upload an EVTX file of 100 MB or less.
2. Review the dashboard summary, activity chart, severity distribution, and
   recent events.
3. Use the Event ID, source, date range, severity, or keyword controls to
   narrow the event list. Keyword search can be used alongside severity
   filters.
4. Select an event in the table to view its details.
5. Clear the filters to display all events again.

