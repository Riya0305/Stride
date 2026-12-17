# Stride

A goal tracker for academic and personal goals, with streaks, charts, a friends leaderboard and movie-ticket invites.

```bash
npm install
npm run dev
```

## What works now
- Onboarding: name, major, career goals, reminder channel (email / text / none), theme
- Goals: personal or academic, one-off or repeating (every day, weekdays, or chosen days)
- Home: today's checklist, streak, weekly %, 7-day bars, academic/personal balance, 12-week heatmap
- Friends: weekly leaderboard (10 pts per goal), shareable ticket invite at `/invite?from=…`
- Five themes: Navy & Cream, Midnight, Forest, Graphite, Plum
- Installable on a phone's home screen (web app manifest)

Data is saved in the browser (localStorage) for now.

## Reminders
Copy `.env.example` to `.env.local` and fill in Resend (email) and/or Twilio (texts) keys.
Settings → "Send a test reminder" sends one right away. Scheduled daily reminders need a
database plus a cron job (e.g. Vercel Cron) and come with accounts.

## Next steps
1. Accounts with phone-number sign-in (e.g. Supabase Auth or Firebase Auth with SMS codes)
2. A database so friends' scores sync to each other's leaderboards
3. Daily reminder cron job
4. Wrap with Capacitor for the iOS and Android app stores
