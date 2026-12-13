# LogSentinel

LogSentinel is a full-stack Windows Event Log analysis application for uploading EVTX files, extracting event details, and reviewing operational or security activity in an interactive dashboard.

**Live application:** https://windows-event-log-web-970856322553.us-central1.run.app/

**GitHub repository:** https://github.com/veryslowcar/windows-event-log-analyzer

> Processing large EVTX files may take time.

## 1. Project Description

Windows EVTX files are binary and difficult to inspect outside Windows tools. LogSentinel provides a browser-based workflow for uploading EVTX logs, extracting event metadata and messages, filtering records, and reviewing event activity.

The Flask backend validates and processes uploads with `python-evtx`. The React frontend presents summary metrics, charts, searchable event records, and individual event details.

The application is intended for IT and security students, system administrators, developers, support staff, and analysts.

## 2. Project Links

| Resource | Link |
| --- | --- |
| Live application | [LogSentinel](https://windows-event-log-web-970856322553.us-central1.run.app/) |
| GitHub repository | [veryslowcar/windows-event-log-analyzer](https://github.com/veryslowcar/windows-event-log-analyzer) |
| Jira project board | [Jira](https://veryslowcar.atlassian.net/jira/software/projects/RAL/boards/2/timeline?atlOrigin=eyJpIjoiMzUzNzIxMjgyYTY4NGMyNzk3YWExNzNkNzcwNGUzOWMiLCJwIjoiaiJ9) |
| Confluence workspace | [Confluence](https://veryslowcar.atlassian.net/wiki/spaces/~712020e88158c815da4bb094a87685e88cbf23/pages/262145/Project+Overview) |

## 3. Application Features

### MVP features

- Upload EVTX files by file picker or drag and drop
- Validate file extension, size, EVTX magic header, and event structure
- Extract event ID, timestamp, source, severity, channel, keywords, task category, and message
- Display event totals, critical/error/warning/information counts, activity, and severity distribution
- Filter by Event ID, source, date range, and severity
- Search event metadata and messages
- Inspect individual event details
- Paginate event results in groups of 100
- Switch among logs uploaded during the current browser session

### User experience improvements

- Upload progress and processing states
- Success and error messages
- Responsive event tables
- Expanded long-message display
- Recent-events list
- Localized timestamps
- Security Audit Success/Failure keyword labels
- Windows Event Viewer-style columns for recognized channels

## 4. Application Screenshots

**Dashboard:** [LogSentinel dashboard](docs/screenshots/dashboard.png)

**Event filtering:** [LogSentinel event Filtering](docs/screenshots/Event%20Filtering.png)


## 5. Technology Stack

| Technology | Purpose |
| --- | --- |
| React 18 | Interactive frontend and application state |
| Vite 6 | Frontend development and builds |
| Vitest / Testing Library / jsdom | Frontend tests |
| CSS | Responsive interface styling |
| Python 3.12 | Backend runtime |
| Flask 3 | REST API and upload handling |
| python-evtx | EVTX parsing |
| Docker / Docker Compose | Containerized local environment |
| GitHub Actions | Automated testing and deployment |
| Google Cloud Run | Frontend and backend hosting |
| Google Cloud Build | Alternate container build configuration |
| Git / GitHub | Source control and pull requests |

## 6. System Architecture

The React frontend sends EVTX files to Flask through `/api/upload`. Flask validates the file and uses `python-evtx` to read and normalize event records. React receives the JSON response and applies dashboard calculations and filters in the browser.

```mermaid
flowchart LR
    User[Browser] --> React[React frontend]
    React -->|POST /api/upload| Proxy[Nginx or Vite proxy]
    Proxy --> Flask[Flask API]
    Flask --> Validate[File and EVTX validation]
    Validate --> Parser[python-evtx parser]
    Parser --> JSON[Normalized event JSON]
    JSON --> Flask --> Proxy --> React
```

Vite proxies `/api` to the backend during local Docker development. Nginx performs the same API proxy role in the deployed frontend container.

## 7. Project Structure

```text
.github/workflows/ci.yml       # CI and deployment
backend/app.py                 # Flask routes and errors
backend/tests/                 # API and parser tests
backend/Dockerfile             # Local backend container
backend/Dockerfile.cloudrun    # Gunicorn container
frontend/src/App.jsx           # Upload, filtering, and event table
frontend/src/DashboardOverview.jsx
frontend/src/SeverityDistribution.jsx
frontend/src/EventDetailsPanel.jsx
frontend/src/*.test.jsx
frontend/Dockerfile
frontend/Dockerfile.cloudrun
frontend/nginx.conf.template
frontend/vite.config.js
logprocessor/evtx_parser.py    # EVTX parsing
docker-compose.yml
cloudbuild-backend.yaml
cloudbuild-frontend.yaml
```

## 8. Installation and Setup

### Prerequisites

- Docker Desktop or Docker Engine with Compose
- Git
- Optional: Python 3.12 and Node.js for development outside Docker

### Docker

```bash
git clone https://github.com/veryslowcar/windows-event-log-analyzer.git
cd windows-event-log-analyzer
docker compose up --build
```

Open http://localhost:5173. The backend health endpoint is http://localhost:5000/api/health.

Stop the environment:

```bash
docker compose down
```

### Local development

Backend:

```bash
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements-dev.txt
python -m flask --app backend.app run --host=0.0.0.0 --port=5000
```

Frontend:

```bash
cd frontend
npm ci
npm run dev
```

## 9. Application Usage

1. Open LogSentinel.
2. Select or drag an EVTX file no larger than 100 MB.
3. Wait for validation and parsing to finish.
4. Review dashboard totals, activity, and severity.
5. Filter by Event ID, source, dates, severity, or keywords.
6. Select **View details** to inspect an event.
7. Navigate 100-event result pages.
8. Clear filters or switch among uploaded logs.

## 10. REST API Documentation

### `GET /api/health`

```bash
curl http://localhost:5000/api/health
```

Returns `200 OK`:

```json
{"status": "ok"}
```

### `POST /api/upload`

Accepts `multipart/form-data` with a required `file` field.

```bash
curl -X POST -F "file=@System.evtx" http://localhost:5000/api/upload
```

The `201` response includes `message`, `filename`, `upload_id`, `event_count`, and an `events` array.

| Status | Error |
| --- | --- |
| `400` | Missing file or unsupported extension |
| `413` | Upload exceeds 100 MB |
| `422` | Invalid EVTX data or malformed event record |

Example event fields: `event_id`, `timestamp`, `source`, `severity`, `channel`, `keywords`, `task_category`, and `message`. Missing metadata may be `null`.

## 11. Automated Testing

Backend tests use pytest and Flask's test client. Verified coverage includes health, upload validation, size limits, invalid EVTX files, parser fallback behavior, and event metadata.

```bash
python -m pytest backend/tests
```

The verified backend suite contains 27 tests.

Frontend tests use Vitest, Testing Library, and jsdom. Verified coverage includes upload workflows, validation, filtering, search, event details, and severity visualization.

```bash
npm test --prefix frontend
```

The verified frontend suite contains 8 tests across 2 test files. Coverage thresholds are not configured.

## 12. Docker Containerization

`docker-compose.yml` runs the frontend and backend and mounts a named `event-uploads` volume.

- `frontend/Dockerfile`: Vite development server on port 5173
- `frontend/Dockerfile.cloudrun`: Vite build followed by Nginx on port 8080
- `backend/Dockerfile`: Flask development server on port 5000
- `backend/Dockerfile.cloudrun`: Gunicorn on port 8080

Docker provides consistent dependencies, ports, and startup behavior across development machines.

## 13. Continuous Integration and Deployment

`.github/workflows/ci.yml` runs on pushes and pull requests:

- Backend: Python 3.12, `pytest`
- Frontend: Node.js 24, `npm ci`, Vitest, and Vite build

Deployment runs only for successful pushes to `main`.

```mermaid
flowchart LR
    Trigger[Push or pull request] --> Backend[Backend tests]
    Trigger --> Frontend[Frontend tests/build]
    Backend --> Main{Successful main push?}
    Frontend --> Main
    Main --> Auth[Authenticate Google Cloud]
    Auth --> Push[Push SHA-tagged images]
    Push --> API[Deploy backend]
    API --> Health[Check /api/health]
    Health --> Web[Deploy frontend]
```

## 14. Google Cloud Deployment

LogSentinel uses separate Cloud Run services for the frontend and backend. SHA-tagged images are stored in Artifact Registry.

GitHub Actions authenticates with `GCP_SA_KEY` and requires project, region, repository, backend service, and frontend service variables. The frontend receives the backend URL as `API_PROXY_TARGET`.

Required variables:

- `GCP_PROJECT_ID`
- `GCP_REGION`
- `GCP_ARTIFACT_REGISTRY_REPOSITORY`
- `GCP_BACKEND_SERVICE`
- `GCP_FRONTEND_SERVICE`

Required secret:

- `GCP_SA_KEY`

Never commit the service-account key. `cloudbuild-backend.yaml` and `cloudbuild-frontend.yaml` provide alternate Cloud Build deployments.

## 15. Security and Error Handling

Implemented controls include:

- EVTX extension and header validation
- 100 MB upload/request limits
- UUID-based server filenames
- Temporary parsing directory
- JSON error responses
- Frontend upload and network error handling
- Secret-based Google authentication
- HTTPS from managed Cloud Run URLs

## 16. Git and GitHub Workflow

Development follows feature branches and pull requests:

1. Create a feature or fix branch.
2. Implement and test locally.
3. Commit with a descriptive message.
4. Open a pull request into `main`.
5. Run automated checks.
6. Review and merge.
7. Deploy successful `main` commits.

## 17. Troubleshooting

| Issue | Resolution |
| --- | --- |
| Docker containers do not start | Start Docker Desktop and run `docker compose up --build` |
| Frontend cannot reach the API | Check backend logs and `API_PROXY_TARGET=http://backend:5000` |
| Missing Python dependencies | Activate `.venv` and install `backend/requirements-dev.txt` |
| Missing npm dependencies | Use Node.js 24 and run `npm ci --prefix frontend` |
| Unsupported file | Select a file ending in `.evtx` |
| `413` response | Use a file smaller than 100 MB |
| `422` response | Verify that the EVTX file is valid and undamaged |
| Deployment failure | Inspect Cloud Run logs and GitHub variables/secrets |

## 18. Known Limitations

- Uploads are limited to 100 MB.
- Parsing is synchronous and can be slow.
- Events are held in browser memory rather than a database.
- Upload switching is limited to the current browser session.
- There is no API for previous uploads.
- API responses are not server-side paginated.
- Rendered messages may fall back to general event metadata.
- Coverage thresholds are not configured.
- Cloud Run storage is not a durable event database.
- Public services are unauthenticated.
- Files are not malware-scanned.

## 19. Future Improvements

- Authentication and role-based access control
- Persistent PostgreSQL or Cloud SQL storage
- Asynchronous processing and progress updates
- Server-side filtering and pagination
- CSV, JSON, and PDF exports
- Saved searches and security detection rules
- Malware scanning and stronger upload validation
- Cloud Run metrics, tracing, alerts, and structured logs
- Durable cloud storage and retention policies
- Coverage thresholds and end-to-end tests

