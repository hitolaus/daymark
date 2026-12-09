---
name: Daymark
description: A shared family calendar and Star Club for a portrait kitchen iPad.
colors:
  masthead: "#151e30"
  page: "#10151e"
  surface: "#192231"
  alternate: "#212c3e"
  today: "#393124"
  star-club: "#181e30"
  ink: "#ece8e1"
  muted: "#b3bcca"
  accent: "#b9c9ff"
  gold: "#efc47b"
  line: "#364358"
  control-line: "#8593ac"
  error: "#ffb1b8"
typography:
  display:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(2.4rem, 7vw, 4.4rem)"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-.035em"
  headline:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(1.65rem, 4.4vw, 2.3rem)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-.027em"
  star-headline:
    fontFamily: "Manrope, sans-serif"
    fontSize: "clamp(2.15rem, 6.2vw, 3.55rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-.04em"
  body:
    fontFamily: 'Manrope, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "16px"
    fontWeight: 500
  label:
    fontFamily: 'Manrope, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: ".81rem"
    fontWeight: 800
rounded:
  field: "8px"
  button: "9px"
  profile-card: "13px"
  agenda: "14px"
  panel: "16px"
  portrait: "50%"
spacing:
  shell-gutter: "34px"
  section-gap: "27px"
  profile-gap: "9px"
  touch-target: "44px"
components:
  masthead:
    backgroundColor: "{colors.masthead}"
    textColor: "{colors.ink}"
  agenda:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.agenda}"
  star-club:
    backgroundColor: "{colors.star-club}"
    rounded: "{rounded.panel}"
    padding: "18px"
  profile-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.profile-card}"
    padding: "11px 8px 8px"
  profile-portrait:
    rounded: "{rounded.portrait}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.button}"
    padding: "0 12px"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.page}"
    rounded: "{rounded.button}"
    padding: "0 12px"
  text-field:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "8px 10px"
---

# Design System for Daymark

## Overview

The masthead puts the current date and time at the top. A seven-day agenda follows, with Star Club below. A smiling gold star sticker, colored portrait rings, and visible scores make the club easy for kids to recognize and use.

## Colors

Daymark uses dark surfaces across the wall display, including dialogs and form controls. The default **Midnight** palette pairs a navy canvas with blue accents. **Plum** uses muted violet and lilac. **Ember** uses warm charcoal and copper. **Rose** uses a near-black plum canvas, a rose masthead date with ribbon-like linework, lilac weekdays, and a raspberry Today row. Its Star Club pairs dusty pink with portrait cards tinted by each member’s ring color. Rounded controls and rose dialog headings carry the palette into Settings and the star game. Settings applies the choice immediately and remembers it on the device.

The agenda alternates dark row surfaces with fine separators. Today has a warm highlight and a gold text label. Star Club uses subdued surfaces so portrait-ring colors and gold awards stay easy to spot.

## Typography

Fraunces sets the current date and the calendar title. **Star Club** uses a large, heavy Manrope heading. Manrope also sets the clock, event times, supporting text, buttons, and star totals. The clock, event times, and totals use tabular figures.

## Layout

The calendar and Star Club share a centered column up to 928 px wide, including 34 px side padding. On portrait tablets, the board uses the full width with 16 px side padding or the device’s safe-area inset, whichever is larger. The header aligns to the same edges. The agenda shows seven dated rows. On the portrait iPad, event titles use 24 px Manrope, weekdays use 22 px, event times use 18 px, and dates use 16 px. The weekday and date sit on the left. On wider agendas, two events can share a row, with the time directly above each title. On narrower agendas, events stack with the time before the title. Star Club fits up to four equal profile columns to the household size, with the round deadline, **Activity**, and **Add person** above the cards.

At 570 px and below, the page gutters, agenda columns, portraits, and star sticker tighten. Star Club uses up to two profile columns. At 440 px and below, the day heading sits above its events, and the range and arrows can wrap below the calendar title.

## Elevation & Depth

Dark surfaces and fine borders distinguish panels and cards. Decorative rings sit behind the masthead date and time. A translucent black backdrop separates dialogs from the board. After a correct answer, a five-second celebration fills the screen with confetti, a cheering mascot, and a large +1. Reduced motion keeps the newly earned star highlighted and shows the confirmation toast.

## Shapes

Panels and controls use gently rounded rectangles, with a circular Settings button. Circular portraits use a 3 px member-colored ring and a light inset. A member’s initial appears when a photo is unavailable, and the ring color stays with the profile across edits.

## Components

### Weekly calendar

The agenda shows Monday through Sunday for the selected week. Every row leads with its weekday, and today has a label beside its date. A consistent weekday column and closely paired times and titles let readers scan from the day to its plans. Empty days say “No plans.” The arrows move one week, and **Back to this week** returns to the current week.

### Star Club

The Star Club header pairs its smiling star mascot with the invitation to tap a portrait. Each member’s card carries their portrait-ring color, name, a prominent current-round count, and ten round star slots. A compact +N badge shows additional stars alongside the collection. Tapping the portrait opens a multiplication question with a dedicated number keypad. A correct answer adds one star.

The round ends Sundays at 20:00 in the household’s time zone. Current totals start fresh each round. **Activity**, beside **Add person**, shows recent awards and lets users undo awards from the current round.

The QR button beside Settings opens the phone star page. The phone page shows only the family portraits and opens the same multiplication keypad as the wall display. Phone awards update the board and play its celebration.

### Profile photos

The add and edit forms pair the circular preview with **Take photo**. The pencil button at the top right of each card opens that person’s profile. **Delete profile** asks for confirmation before removing the profile, photo, and stars.

### Controls and forms

Settings, week arrows, dialog close, standard buttons, inputs, and portrait actions use 44 px minimum tap heights or fixed dimensions. The number keypad uses 56 px keys on the portrait iPad. Keyboard focus uses a visible 2 px outline with space around the control.
