# Live cold checks

Each evening at 18:00 IST Basera reads tonight's forecast minimum for Safdarjung from Open-Meteo, compares it with the 1991 to 2020 normal for the date and applies the IMD rule for the plains. The result sets the night's severity. The night runs at every level.

These rows are copied from the night items the check wrote to the table. Nothing here is simulated.

| Night       | Read at (IST) | Forecast minimum | Normal for the date | Departure | Severity | 02:00 revisits |
| ----------- | ------------- | ---------------- | ------------------- | --------- | -------- | -------------- |
| 17 Dec 2026 | 17:59         | 9.6 °C           | 9.0 °C              | +0.6 °C   | mild     | off            |
| 18 Dec 2026 | not run       |                  |                     |           |          |                |
| 19 Dec 2026 | pending       |                  |                     |           |          |                |
| 20 Dec 2026 | pending       |                  |                     |           |          |                |

## Notes

- The check for 18 Dec was missed. The 18:00 schedule needs Lambda, which is on hold on this account, so the check is started by hand with `pnpm coldcheck`, and that evening it was not started. The row is left empty and no value was filled in afterwards.
- A night with no check still runs. It is treated as mild, so refusals are recorded and no 02:00 revisit is queued.
- Severe nights in the demo and in the replay are tagged SIMULATED. No live night so far has been severe.

## The rule

- Cold when the minimum is 10 °C or less and 4.5 to 6.4 °C below normal, or the minimum is 4 °C or less.
- Severe when the minimum is more than 6.4 °C below normal, or the minimum is 2 °C or less.
- Mild otherwise.

This is one station and one night. Basera says "cold night by the IMD threshold" and never that IMD declared a cold wave. The rule is in `shared/coldRule.ts` and the check is in `functions/coldcheck/handler.ts`.
