# LaunchTrack Case Study

## Background

LaunchTrack was created as an implementation-management MVP for project managers and delivery teams responsible for multiple client software implementations. The product brings project setup, execution tracking, operational attention items, and weekly reporting into one connected workspace.

The application was developed iteratively. Each phase introduced a focused capability, connected it to the shared client-side data model, and preserved the behavior delivered in earlier phases.

## Problem

Implementation work is often distributed across spreadsheets, email, task lists, meeting notes, and manually assembled status reports. When these sources are maintained separately, teams can encounter duplicated updates, inconsistent status information, missed deadlines, and limited visibility into project risk.

LaunchTrack addresses this problem by allowing implementation details, tasks, risks, issues, project health, progress, and reporting to share the same underlying project context.

## Users

LaunchTrack is designed for:

- Project managers
- Implementation managers
- Client onboarding teams
- Professional services teams
- Small delivery teams managing several implementations at once

## Scope

The MVP focuses on a browser-based, single-user workflow. It supports the implementation lifecycle from project creation through operational tracking, weekly reporting, publication, and historical review.

The scope intentionally excludes authentication, multi-user permissions, shared cloud storage, notifications, and real-time collaboration. Data is stored in the browser with `localStorage`, keeping the MVP self-contained while establishing clear data relationships for a future shared backend.

## Major Features

- Dashboard KPIs for active implementations, project health, upcoming go-lives, and overdue tasks
- A combined Attention Needed view for blocked and overdue tasks and high-priority risks or issues
- Client implementation creation, editing, archiving, restoration, stage tracking, health, and progress
- Task creation, editing, filtering, overdue detection, archiving, and restoration
- Risk and issue creation, editing, filtering, archiving, and restoration
- Client detail pages that connect implementation, task, and risk information
- Generated weekly report drafts based on current project data
- Editable project-manager commentary within report drafts
- Immutable published report snapshots and historical report browsing
- Browser printing and Save as PDF for published reports
- Responsive tables that retain access to important columns across screen sizes

## Key Product Decisions

### Use one connected project model

Tasks and risks or issues are linked to stable implementation identifiers. The same records power client details, global views, dashboard calculations, and generated reports, reducing repeated data entry and keeping views consistent.

### Separate live drafts from published history

Current weekly reports are generated from live implementation, task, and risk data and can include editable project-manager commentary. Publishing creates an immutable snapshot, so later project changes do not rewrite historical reports.

### Archive instead of permanently deleting

Implementations, tasks, risks, and issues can be archived and restored. Archived records are removed from active calculations and views by default while remaining available for historical review.

### Preserve semantic status colors

The visual system uses an aubergine and warm-neutral brand palette, while semantic colors remain distinct for states such as On Track, At Risk, Delayed, Blocked, Overdue, Complete, and Archived.

### Use the browser's native print workflow

Published reports use a dedicated print layout and the browser's native print dialog. This supports printing and Save as PDF without introducing a separate PDF-generation library.

## Challenges and Fixes

### Sharing data across independent views

Implementation, task, and risk information needed to remain consistent across the Dashboard, global lists, client details, and reports. Shared storage modules, stable record identifiers, and update events provide a single client-side source for each record type and allow affected views to refresh after changes.

### Preventing duplicate seed data

The initial mock records needed to remain available without being recreated on every refresh. Storage initialization checks for existing data before seeding, and saved records retain stable identifiers.

### Keeping active metrics historically accurate

Archived implementations and records should remain readable without affecting active KPIs, overdue counts, attention items, or normal global lists. Active calculations explicitly exclude archived data, while opt-in Include Archived controls expose preserved records where appropriate.

### Handling overlapping attention conditions

A task can be both blocked and overdue. Dashboard and report logic deduplicates the task and presents a combined reason instead of showing the same work twice.

### Protecting published reports from later edits

Live project data changes over time, but published reports need to preserve what was communicated for a reporting period. Publication stores a complete historical snapshot, and the published view is read-only.

### Supporting readable tables at different widths

The application contains several information-dense tables. Column sizing, controlled wrapping, and horizontal scrolling on genuinely narrow screens keep important fields and actions accessible without removing data.

### Enabling reliable PDF output

The print action was isolated in client-side UI and calls `window.print()` directly. Print-specific styling removes application chrome and formats the selected published report for the browser's print and Save as PDF workflow.

## Testing Approach

Testing covered the connected workflows most likely to affect multiple areas of the application:

- Creating and updating implementations, tasks, risks, and issues
- Archiving and restoring records
- Search and filter combinations
- KPI and overdue-count accuracy
- Blocked and overdue task behavior
- Generated report content and project-manager commentary
- Publishing and preserving historical snapshots
- Report selection and published-history filtering
- Browser printing and Save as PDF
- Responsive table layouts
- Persistence after browser refresh

Final technical validation included linting, TypeScript type checking, and a production build. All checks passed, and all application routes built successfully.

## Lessons Learned

- A shared data model is essential when the same operational records appear in dashboards, detail pages, and reports.
- Stable identifiers and seed-once initialization prevent local persistence from producing duplicate records.
- Archive behavior should be defined separately for visibility, calculations, and historical access.
- Live generated reports and immutable published reports serve different user needs and should remain distinct concepts.
- Semantic color is part of the information architecture and should not be replaced by decorative branding.
- Native browser capabilities can provide a practical MVP solution for printing and PDF export when paired with purpose-built print styles.
- Incremental delivery and validation make it easier to extend connected workflows without breaking earlier functionality.

## Future Roadmap

- Authentication and role-based access
- A shared cloud database
- Team collaboration
- Notifications and reminders
- Audit history
- Advanced reporting
- Cloud deployment
