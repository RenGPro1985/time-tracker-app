# Staff Year End Bonus view (built in 2026-12-06-b43)

Policy (Option A, approved 2026-12-06): the full-year bonus (Jan 1 – Dec 31) is paid on the **3rd Saturday of December** (2026 → Dec 19).
It assumes no absences after the data cut-off. Any PA/SL or OUT day after that is settled as a **true-up on the Jan 15 payout** via PHP Adjustments.

## One-time setup
Run `supabase/yeb.sql` in the Supabase SQL Editor (safe to re-run). It creates `yeb_published` with RLS:
staff read only their own row and only while `visible = true`; admins read/write all.

## Admin flow (YTD Attendance & YEB → "🎄 Staff bonus view" bar)
1. **📣 Publish numbers / Update numbers**: saves one row per staff with a client from the current report (no new downloads). Does not change visibility.
2. **👁 Visible to staff: ON/OFF**: shows/hides every staff card at once (enforced by RLS, not just hidden in the UI).
3. **💸 Record payout (Dec 19)**: copies each person's published forecast into `paid_amount` / `paid_on`. Click Update numbers first so it matches what you pay.
4. **January**: refresh the 2026 report once data reaches Dec 31. The last column switches from *Forecast · paid Dec 19* to **True-up (final − paid)**. Enter those amounts in PHP Adjustments for the Jan 15 payout, then Update numbers so staff see the final true-up.

## Staff view
- **Contractor Profile**: "🎄 My Year End Bonus" card right after My Contract Fee. Before payout the big number is the full-year bonus; after Record payout it shows "Paid on Dec 19"; after the final January update it shows the true-up line.
- **Time Tracker**: gold notice at the top until payout day, with a View button to the card.
- One small read per session (own row only). Collected 13th month is never shown to staff.

## Checks before turning visibility ON
- Compare 3 staff (rate change mid-year, new hire, many OUT days) between the table and their card (use View As).
- A staff login cannot see another person's row, and sees nothing while visibility is OFF.
