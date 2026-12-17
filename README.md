# Lowkey a Game website

Static site for Lowkey a Game (Institution Innovation Council, VIT-IST, Innovation Week 2027).
No build step: upload the folder to any static host.

## Files

| File | What it is |
| --- | --- |
| `index.html` | All page content: home, schedule, workshop and guest, rules and judging, key details, register, results, contact |
| `config.js` | **The only file organisers need to edit**: dates, venue, guest, prizes, fee, contacts, logos, registration link, theme, results |
| `styles.css` | Look and layout |
| `app.js` | Pixel art, live schedule ("You are here"), deadline countdown, day tabs |
| `fx.js` | Three.js 3D world behind the page (camera flies as you scroll), robot guide, 3D scroll-in, card tilt, click sparks, sound effects |
| `motion.js` | Anime.js motion: title letters drop in and hop on hover, score bars sweep in, checklist confetti |
| `vendor/anime.umd.min.js` | Anime.js 4.5.0 by Julian Garnier, MIT |
| `wm.js` | Components after Watermelon UI: sliding day-tab pill, header nav pill, command search (Ctrl/Cmd+K or /), register checklist |
| `assets/models/robot.glb` | RobotExpressive by Tomás Laulhé (Quaternius), CC0 |
| `assets/models/arcade/` | Kenney Mini Arcade models (kenney.nl), CC0 |
| `assets/models/*-glb.js` | The same models packed as .js, for hosts that don't serve .glb |
| `assets/sfx/` | Arcade sound effects made with ElevenLabs |
| `assets/` | Favicon; put the official logos and guest photo here |

## Filling in details

Open `config.js` and fill in values as they are confirmed. Anything left empty shows **"To be announced"**.

- **Dates:** set `event.day1` (YYYY-MM-DD). The schedule then marks finished and current stops, Day 2 opens by itself on Day 2, and the countdown to the 1:00 PM submission deadline starts.
- **Registration:** set `registration.url` and switch `status` to `"open"`. All Register buttons then go to the form. Use `"closed"` after the deadline.
- **Logos:** drop the official files into `assets/` and set `logos.council` / `logos.vitist`.
- **Theme:** add `theme.title` and set `revealed: true` **only at the 2:00 PM announcement**. Until then, keep it out of the file: everything in `config.js` is public once uploaded.
- **Results:** the Results section and its nav link stay hidden until `results.published` is `true`. Add `entries` **only after scores are locked**, so team names are never linked to games early.

## Preview a moment of the event

Add `?now=` to the address to see the site as it will look at any time (the dates in `config.js` must be set):

```
index.html?now=2027-02-15T14:40   (Day 1, just after the theme reveal)
index.html?now=2027-02-16T12:30   (Day 2, 30 minutes before the deadline)
```

## Accessibility

Phone-first layout with a bottom tab bar, large touch targets, visible keyboard focus, a skip link, keyboard-operable day tabs (arrow keys, Home and End). Animation is off for visitors whose device asks for reduced motion, and sound is off until the visitor turns it on.

## Brief items still waiting on organisers

Dates and venue, guest details and photo, judges, prizes, registration deadline, fee and eligibility, the registration form and its final fields, the submission method, coordinator contacts, and the official logos.
