## WhatsApp Web & Mobile Shell Upgrade (Zero Feature Removal)
1. **Authentic WhatsApp Dark Palette:**
   - Primary surfaces/chat list: `#111b21`
   - Top bars, left rail, incoming bubbles, panels: `#202c33`
   - Chat canvas background: `#0b141a` (with subtle low-opacity WhatsApp-style dark doodle/geometric SVG pattern)
   - Outgoing message bubble: `#005c4b`
   - Primary accent / unread badge / FAB / active pill: `#00a884`
   - Hairline dividers: `#222d34`, primary text: `#e9edef`, secondary/timestamps: `#8696a0`, blue read ticks: `#53bdeb`.
2. **Desktop (`md:+` / Laptop) = WhatsApp Web 3-Part Split:**
   - Far-left slim icon rail (`64px`, `#202c33`): `Chats`, `Spaces` (Communities), `DMs`, plus `Manage Groups` and `Admin Console` (admins only), and `Mobile View` + Profile avatar at bottom.
   - Middle list pane (`360px–400px`, `#111b21`, `border-r border-[#222d34]`): Search bar, filter pills (`All`, `Unread`, `Pinned`, `Groups`, `DMs`), and WhatsApp-style chat rows or `Spaces` Communities view.
   - Right main pane (`flex-1`, `#0b141a`): Active Chat/Room/DM stays open alongside the list; when `Manage Groups` or `Admin Console` is selected, it opens cleanly in the main pane; when no chat is open, show a clean WhatsApp-style empty welcome panel.
3. **Mobile (`<768px`, `360–390px`) = WhatsApp Mobile:**
   - Top bar (`#111b21`): `Campus Hub` title on left, Search & Profile/Menu (`...` or avatar) on right.
   - Bottom nav (`#111b21`, green pill highlight behind active icon): `Chats`, `Spaces` (Communities), `DMs` (+ `Admin` for admins). Hidden when inside an open chat.
   - Tapping any chat opens full-screen chat view with Back arrow and smooth slide transition.
4. **Preserve Every Existing Feature:** Keep demo dataset seeding (`DATA_SCHEMA_VERSION = "v7_demo_cse_mech_8blocks"` with `CSE` & `MECH`, 8 Men's/Women's `Block A–D` hostel blocks with `Cleaning` & `Warden Connect`, `Day Scholars Lounge`, Universal groups, year-specific general/core/elective subjects, and 4 quick-fill demo students), same-name Men's & Women's hostel blocks, strict profile visibility, 3-step Guided Creator, `Manage Groups` vs `Admin Console` split, full WhatsApp chat/DM features, `Mobile View`, `Why Switch?`, `Message Admin`, `Reset Demo Data`, and `Sign Out`.