/*
  Prompt.jam(): site settings
  ===========================
  Everything the organisers still need to confirm lives in this one file.
  Leave a value as "" (or an empty list) and the site shows "To be announced".

  - Dates use YYYY-MM-DD. Schedule times are India time (IST, +05:30).
    Once day1 is set, the schedule marks "You are here" and the deadline
    countdown starts on its own.
  - This file is public the moment it is uploaded. Do NOT type the theme
    in before it is announced (Day 1, 2:00 PM), and do NOT add results
    before the scores are locked.
  - Preview any moment of the event by adding ?now= to the address,
    for example index.html?now=2027-02-16T12:15
*/
window.JAM_CONFIG = {
  event: {
    day1: "",            // e.g. "2027-02-15"
    day2: "",            // leave "" to use the day after day1
    venue: "",           // e.g. "Seminar Hall 2, Main Block"
    utcOffset: "+05:30"
  },

  registration: {
    status: "soon",      // "soon" | "open" | "closed"
    url: "",             // link to the registration form, used when status is "open"
    deadline: "",        // e.g. "10 February 2027, 11:59 PM"
    fee: "",             // e.g. "Free" or "₹200 per team"
    eligibility: ""      // e.g. "All VIT students, any year and branch"
  },

  submission: {
    method: ""           // e.g. "Upload to the jam's itch.io page (link shared at 2:00 PM)"
  },

  guest: {
    name: "",
    photo: "",           // path to a square image, e.g. "assets/guest.jpg"
    profile: ""          // two or three sentences
  },

  // e.g. [{ place: "Winner", reward: "₹10,000" }, { place: "Runner-up", reward: "₹5,000" }]
  prizes: [{ place: "Total prize pool", reward: "₹30,000" }],

  // e.g. [{ name: "Full Name", role: "Coordinator", phone: "+91 98765 43210", email: "name@example.com" }]
  contacts: [],

  logos: {
    council: "",         // e.g. "assets/iic-logo.png"
    vitist: ""           // e.g. "assets/vit-ist-logo.png"
  },

  theme: {
    revealed: false,     // switch to true only at the announcement
    title: ""
  },

  results: {
    published: false,    // switch to true only after the awards
    // e.g. [{ rank: 1, team: "Team name", game: "Game title", score: 87.5 }]
    entries: []
  }
};
