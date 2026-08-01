# LaunchTrack

## Project Overview

LaunchTrack is a web-based implementation management application designed to help project and implementation managers organize multiple client projects in one place.

The application provides a centralized workspace for managing client implementations, project stages, tasks, risks and issues, progress, and weekly status reports. Users can create and update implementations, monitor work that requires attention, archive completed records, generate editable report drafts, publish historical report snapshots, and export reports as PDFs.

The goal of the MVP was to create a practical, easy-to-use tool that supports the full implementation lifecycle—from project setup and execution through reporting and closeout.

For a detailed product and implementation narrative, read the [LaunchTrack case study](docs/case-study.md).

## Problem Statement

Implementation managers often track project information across disconnected tools such as spreadsheets, emails, task lists, meeting notes, and manually created status reports.

This can lead to:

- Outdated or duplicated information
- Missed deadlines
- Poor visibility into risks and blockers
- Inconsistent reporting
- Repeated manual work

LaunchTrack connects implementation details, tasks, risks, project health, progress, and reporting in one application.

## Target Users

- Project managers
- Implementation managers
- Client onboarding teams
- Professional services teams
- Small delivery teams managing multiple client implementations

## Core Features

- Client implementation tracking
- Implementation stages and progress
- Task creation, editing, archiving, and restoration
- Risk and issue tracking
- Overdue and blocked-work visibility
- Dashboard KPIs and attention-needed items
- Editable weekly report drafts
- Read-only published historical reports
- Archived project access
- Print and PDF export
- Browser-based `localStorage` persistence

## How the Data Flows

Each type of information is entered in the relevant section of the application.

For example:

- Project details are entered in the client implementation area.
- Tasks are created within a client implementation.
- Risks and issues are recorded within the same implementation.

That information is then reused automatically across:

- Dashboard summaries
- Global task views
- Global risk and issue views
- Client details
- Weekly status reports

This reduces the need to manually re-enter the same information in multiple places.

## Example Workflow

Nova Financial provides a concise example of the connected workflow:

- The project is in the Training stage and marked Delayed.
- Tasks include confirming training attendees and obtaining go-live approval.
- A high-priority issue, UAT approval delayed, is recorded.
- The issue appears automatically on the global Risks & Issues page, in KPI totals, in the client detail view, and in the weekly report.
- The project manager can add commentary, publish the report, and export it as a PDF.

## Product Decisions

- Reports combine generated project data with editable project-manager commentary.
- Published reports are immutable historical snapshots.
- Archived projects remain accessible for historical review.
- Semantic status colors were preserved while the brand palette was simplified.
- The application was developed iteratively in small phases, with testing after each major feature set.

## Testing and Validation

The project was tested for:

- CRUD-style flows, using archive and restore instead of permanent deletion
- Archive and restore behavior
- Filter and search behavior
- KPI accuracy
- Overdue task logic
- Report editing and publishing
- Published-history behavior
- PDF printing
- Responsive table layouts
- Data persistence after refresh

Final technical validation confirmed:

- Linting passed
- TypeScript type checking passed
- Production build passed
- All application routes built successfully

## Technical Overview

- Next.js
- TypeScript
- Browser `localStorage`
- Component-based UI
- Client-side data persistence
- Responsive tables
- Browser print and Save as PDF workflow

## Known Limitations

- Persistence is limited to one browser through `localStorage`.
- There is no authentication.
- There is no shared cloud database.
- There are no multi-user permissions.
- There are no notifications.
- There is no real-time collaboration.

## Future Roadmap

- Authentication and user roles
- Shared database
- Team collaboration
- Notifications and reminders
- Audit history
- Advanced reporting
- Cloud deployment

## Prerequisites

- Node.js 22.13 or newer
- pnpm 11

## Run Locally

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in a browser. The root URL redirects to the Dashboard.

## Validation

```bash
pnpm lint
pnpm typecheck
pnpm build
```
