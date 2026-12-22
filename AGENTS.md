# Campus Hub — Master Architecture & UI Spec (From Scratch)

## 1. Core Philosophy (Zero Pre-Seeded Data, Admin Builds From Scratch)
- **Frontend Prototype (`localStorage` only, no backend).**
- **Clean Slate Start:** Start with ZERO pre-seeded departments (`[]`), ZERO hostel blocks (`[]`), ZERO folders (`[]`), ZERO groups (`[]`), and ZERO messages/queries/audit logs.
- **Admin First, Students Second:** Admins create Departments, Hostel Blocks, Folders, and Groups from scratch. Students sign up using the dynamic Departments and Hostel Blocks created by the Admin and immediately see only what matches their profile + Universal groups.
- **Keep Built-In Login Accounts:** Keep ready-to-use Admin Team accounts (`admin@university.edu`, `academics.admin@university.edu`, `placements.admin@university.edu` / `Admin@1234`) and optional Student test accounts, plus full Student Sign Up. `Sign Out` clears only `currentUser`.

## 2. Dynamic Entities & Same-Name Hostel Block Rule
- **Departments:** `Array<{ id: string; name: string }>`. Created/renamed/deleted by Admin in `Manage Groups` (or inline in creator).
- **Hostel Blocks:** `Array<{ id: string; name: string; hostelType: "mens" | "womens" }>`.
  - **CRITICAL:** The **same block name or letter** (e.g., `"A"` or `"Block A"`) MUST be allowed to exist in **BOTH** `mens` and `womens` simultaneously as two completely separate blocks.
  - Uniqueness is enforced on `(hostelType, name.trim().toLowerCase())` — NEVER on `name` alone.
  - Visibility and user profiles MUST reference `hostelBlockId` (unique ID) + `hostelType`, NEVER just the block name string, so Men's Block A and Women's Block A never collide.
- **Student Sign Up Fields:** Name, `@university.edu` Email, Password, **Gender** (`Male` | `Female`), **Department** (dynamic from Admin list; graceful fallback if empty), **Year** (`1st`–`4th`), **Residence** (`Hostel` | `Day Scholar`), and **Hostel Block** (when `Hostel` is selected, auto-filters Admin-created blocks by `Male -> mens` / `Female -> womens` and saves `hostelBlockId`).

## 3. Strict Visibility Engine (`src/utils/visibility.ts`)
- Every folder and group has:
  - `scope: "universal" | "hostel" | "department"`
  - `parentId: string | null` (supports folders inside ALL 3 scopes)
  - `deptSection?: "general" | "core" | "elective"` (for `department` scope)
  - `visibility: { mode: "universal" | "restricted" | "specific_members", departmentIds: string[], years: number[], hostelTypes: ("mens" | "womens" | "day_scholar")[], hostelBlockIds: string[], allowedUserIds: string[], excludedUserIds: string[] }`
- **Hostels are decoupled from Department & Year:** Hostel groups always leave `departmentIds: []` and `years: []`, filtering strictly by `hostelTypes` / `hostelBlockIds`.
- **Students:** Strictly hide non-matching departments, years, hostel types, and hostel blocks everywhere (Home, Sidebar, Search, Path Sheet, Pinned, Recently Viewed, direct URLs).
- **Admins:** Always see and can open/read/moderate ALL messages in EVERY folder and group (with subtle `Admin View` badge on restricted spaces).

## 4. Admin Workspace Split
- **`Manage Groups` (All Structure & CRUD):** Departments + Hostel Blocks manager, unified **3-step Guided Creator** (shared by `+ Create` and floating `+` FAB), organized 3-section directory (`Universal`, `Hostels` by type+block, `Departments` by dept -> year -> General/Core/Elective), folder-to-group `+ Add Group` button, Edit, Delete, and `Test Visibility` simulator.
- **`Admin Console` (Moderation & Governance ONLY):** `Queries / Mail` (student `"Message Admin"` inbox with unread badge), `Moderation Queue`, `Banned / Requests`, `Team`, and multi-admin attributed **`Audit Log`** (`before -> after`).

## 5. Student UX & Gen-Z Dark Bento Design System
- **Mobile-first (`360–390px` primary, `100dvh`, `16px` inputs, `44px+` touch targets, `overflow-x-clip`), adapting cleanly to desktop (`md:`/`lg:`).**
- **Theme:** Obsidian canvas (`#09090B`), dark slate cards (`#12141B`), hairline borders (`border-white/[0.08]`), frosted glass (`backdrop-blur-md`) headers/bottom nav, `Plus Jakarta Sans` + `tabular-nums`, emerald (`#22c55e`) active/primary accent.
- **Icons (`@phosphor-icons/react`):** `weight="regular"` inactive, `weight="fill"` active. Muted colour tokens per scope (`Buildings` blue, `Books` violet, `Bed` amber, `Globe` teal) inside `40px` rounded icon squares; active group row has green tint, `3px` emerald left bar, filled icon, bold name.
- **Flat 1–2 Tap Student Navigation:** Direct section headers (`UNIVERSAL`, `DEPARTMENT`, `HOSTEL`, `SUBJECTS` with only `Core Subjects` & `Elective Subjects`) — zero redundant wrapper folders.
- **Full WhatsApp Feature Parity:** Shared chat engine for Groups & 1-on-1 DMs (`Reply privately`, tap sender to DM/call/block, `New Message`, `Message Yourself`, swipe-to-reply, privacy toggles, all attachments, polls, events, voice/video notes, view-once, reactions, forward, star, pin, edit, delete, chat lock, `.txt` export, simulated calls).
- **Relocated Utilities:** Profile menu holds `Message Admin`, `Why Switch?` modal, desktop-only `Mobile View` phone-frame preview (`hidden md:flex`, hidden inside `?preview=mobile`), `Reset Workspace`, and `Sign Out`.
- **Verify:** Run `npm run build` after every prompt and fix all errors.