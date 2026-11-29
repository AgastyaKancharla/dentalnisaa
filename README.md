# dentalnisaa

Website for DentalNisaa Oral Care (dentalnisaa.com), built by AgastyaOne.

- `public/` holds the site itself: plain HTML, CSS, JS and images. Edit pages there.
- `app/api/book/route.ts` is the booking connector. The booking page (`public/book.html`) sends
  bookings to `/api/book`, which forwards them to the clinic's Google Sheet via the Apps Script URL in
  the Vercel environment variable `BOOKING_WEBHOOK_URL` (see `docs/BOOKING_BACKEND_SETUP.md`).
- `next.config.js` maps clean addresses (`/doctors` serves `doctors.html`) and redirects links from the
  previous version of the site (`/about`, `/booking`, `/blog`, ...).

The previous Next.js version of the site is kept on the `legacy-nextjs-site` branch.
