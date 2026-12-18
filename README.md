# @otman/ui

Shared UI components for Otman apps (Next.js 16 + React 19 + Tailwind v4). One copy of each component; every Otman repo
installs it from here. Design rules live in the `ui-system` skill (`brands/otman`).

## Components

- `DatePicker`: a controlled date picker (`value` / `onChange`, `"YYYY-MM-DD"`), a replacement for `<input type="date">`.
- `DateInput`: the same picker inside a plain server-action form (`name`, `defaultValue`, `required`).
- `DateRangePicker`: **a start and an end date in one field** (`value` / `onChange`, `{ from, to }`). Click the start,
  then the end. `openStart` / `openEnd` allow "No start" / "No end", and `clearable` allows "Clear". Never use two date
  fields for a range.
- `DateRangeInput`: the range picker inside a plain form (`fromName`, `toName`, `defaultFrom`, `defaultTo`,
  `requireStart`, `requireEnd`).
- Both pickers take `min`, `max`, `disabledWeekdays`, `isDateBlocked` (other days that can't be picked), `isHoliday` (public holidays: red on a red background),
  `disabled`, `locale`
  (`en` / `nb`), `wide`, `className` (extra classes) and `fieldClassName` (replaces the field's default look, to match
  the inputs around it, e.g. on the public website). The calendar opens upwards by itself when there's no room below. Days that can't be picked are greyed out, with no
  hover and no hand cursor.
- `WeekPicker` / `WeekInput`: a Monday–Sunday week. Click any day in the calendar (ISO week numbers down the side) or type
  the week number ("43", "43/2025") and press Enter or Tab. `WeekInput` posts the Monday under `fromName` and the Sunday
  under `toName`.
- `MonthPicker`: ‹ Oct 2026 ›, with the arrows stepping a month and the middle opening the year's months. Controlled
  (`value` "YYYY-MM", `onChange`), so the app decides what a pick does (e.g. `router.push` to that month).
- `DashboardSidebar`: the Otman dashboard's left sidebar (logo, the person, section titles, links, folding groups such
  as "All orders", the phone menu). It only draws; which links a person sees comes from OTman (`buildSidebarNav`, served
  to other apps at `GET /api/dashboard/sidebar`), so every app inside the dashboard shows the same menu. Props: `nav`
  (`null` while loading), `app` (links with the same `app` use `renderLink`, e.g. next/link; other apps' links and
  `newTab` links are plain `<a>`, a full page load), `pathname` (full path, basePath included), `user`, `footer` (the
  app's own buttons; `sidebarLinkBaseClass` gives them the row look).
- `DashboardFrame`: the dashboard page frame (fixed desktop sidebar 300px / 50px rail, phone menu bar). `renderSidebar`
  is called for both, with each one's open state, to pass on to `DashboardSidebar`.
- **Editing a page** (`SectionsForm`, `EditableSection`, `EditPageButton`, `SectionsSaveBar`, `useEditing`,
  `useFormDirty`): pages open read-only, one Edit button (a pencil) opens every section's fields in one form, and a bar fixed at
  the bottom shows Done until something changed, then Save and Cancel. Pass the page's query string as `search`
  (`useSearchParams().toString()`): `?edit` opens the fields, `?saved` closes them. `onClose` is for a new record's page
  (Done/Cancel leave it). The bar starts right of `DashboardFrame`'s sidebar; `innerClassName` lines its buttons up with
  the page.
- `FormRestore` (once in the layout, with `pathname` and `search`): a save that fails redirects back with `?error=…`,
  and FormRestore puts back what was typed. `SectionWithAdd` opens its panel again (`FORM_RESTORED`).
- **Page pieces**: `PageHeader` (title, `back`, actions), `BackLink` (`renderLink` for the app's own links, e.g.
  next/link), `Section`, `SectionWithAdd` (an add button that opens a panel above the list; `onClose` hears its ✕, to forget a failed save's error), `IconButton` (an action as its icon, with
  its name as `label`: tooltip and screen readers), `FormError`, `Empty`,
  `ReadBox` / `ReadField` (a value in a box the size of an input), `RemoveRow` (a row's bin: hides it, deleted on
  Save), `Toast` (e.g. "Saved", with `clearParam`), icons (`TrashIcon`, `PlusIcon`, `CheckIcon`, `PencilIcon`, `CloseIcon`,
  `UndoIcon`, `SendIcon`, `AddLabel`) and button
  classes (`buttonClass`, `ghostButtonClass`, `bigButtonClass`, `bigGhostButtonClass`, `iconButtonClass`,
  `ghostIconButtonClass`, `dangerButtonClass`).
- **Lists** (the rows and what the filters do are the app's): `ListTable` (the table, looking like Otman's user management),
  `ListRow` (a click anywhere on it opens the link in it), `PersonCell` (initial, name and email), `SortTh` (a sortable header: `onSort`, or `href` with
  `renderLink`; `implied` for the default order, which shows no arrow), `SearchInput` (magnifying glass, named by `label`;
  Enter never submits a form around it), `FilterPills` (one filter's choices with their counts) and `StatusTag` (a row's
  status, with a dot), both with a `tone`: amber needs attention, sky under way, emerald done, red turned down.
- `CalendarDayGrid` and the date helpers in `calendar.ts` (`parseIsoDate`, `toIsoDate`, weeks: `isoWeek`,
  `weekStartIso`, `weekFromText`…, months: `addMonthKey`, `monthKeyLabel`…). Server code imports the helpers from
  `@otman/ui/calendar`, which loads no React components.

## Install in an Otman app

1. Install a pinned version:
   ```
   npm install github:itworkotman-design/otman-ui#v0.12.0
   ```
2. `next.config.ts`: compile it like the app's own code:
   ```ts
   transpilePackages: ["@otman/ui"],
   ```
3. `app/globals.css`, after `@import "tailwindcss";`, so Tailwind generates the components' classes:
   ```css
   @source "../node_modules/@otman/ui/src"; /* @otman/ui v0.12.0: update with each version, or the dev server keeps the old classes */
   ```
   The app's `@theme` must define Otman's colors: `logoblue`, `textcolor`, `textColorSecond`, `textColorThird`,
   `linePrimary`, `lineSecondary`.

## Changing a component

1. Change it here, run `npm test` and `npm run typecheck`, bump `version` in `package.json`, commit, tag
   (`git tag v<version>`), and push the commit and the tag.
2. Then in each Otman repo: `npm install github:itworkotman-design/otman-ui#v<version>`, then change the version in the comment
   after the `@source` line in `app/globals.css`. The dev server caches the stylesheet and never notices changes inside
   `node_modules`; editing globals.css makes it read the package's classes again (no restart needed). Then check the app.

Each repo stays on its version until it's updated, so a change can't break a live app untested.
