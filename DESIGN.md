---
name: Daymark
description: A shared family calendar and Star Club for a portrait kitchen iPad.
colors:
  masthead: "#50268b"
  masthead-text: "#fff5fb"
  action: "#7034b5"
  action-text: "#fff9eb"
  wordmark-accent: "#ffc95c"
  page: "#fff4fa"
  paper: "#fffafd"
  ink: "#382253"
  muted: "#654f73"
  line: "#ebdbee"
  focus: "#7832bd"
  star-club: "#ffe5f3"
  star-title: "#662994"
  profile-pink: "#fff2fa"
  profile-lavender: "#eeebff"
  profile-gold: "#fff3cb"
  profile-mint: "#e4faef"
  award: "#ffd46b"
  award-hover: "#ffdf88"
  award-text: "#53294b"
  winner: "#572579"
  field: "#fff9fd"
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
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(2.15rem, 6.2vw, 3.55rem)"
    fontWeight: 700
    lineHeight: 1.02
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
    textColor: "{colors.masthead-text}"
  agenda:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.agenda}"
  star-club:
    backgroundColor: "{colors.star-club}"
    rounded: "{rounded.panel}"
    padding: "18px"
  profile-card:
    backgroundColor: "{colors.profile-pink}"
    rounded: "{rounded.profile-card}"
    padding: "11px 8px 8px"
  profile-portrait:
    rounded: "{rounded.portrait}"
  winner:
    textColor: "{colors.winner}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.button}"
    padding: "0 12px"
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.action-text}"
    rounded: "{rounded.button}"
    padding: "0 12px"
  text-field:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "8px 10px"
---

# Design System for Daymark

## Overview

The purple masthead puts the current date and time at the top. A seven-day agenda follows, with a pink Star Club panel below. A smiling gold star sticker, colorful portrait cards, and a visible score for each family member make the club easy for kids to recognize and use.

## Colors

Deep purple anchors the masthead. A brighter purple marks primary form actions. The agenda alternates near-white and pale lavender day rows with fine separators. Today has a pale gold background, and purple Today and Tomorrow labels sit beside their dates.

Star Club uses a pink panel with alternating pink, lavender, gold, and mint cards. Each person has a persistent portrait-ring color alongside their name. Gold marks the portrait’s award affordance, earned stars in each collection, and the trophy beside the Sunday result.

## Typography

Fraunces sets the current date and section titles. **Star Club** uses a larger, heavier Fraunces heading. Manrope sets the clock, event times, supporting text, buttons, and star totals. The clock, event times, and totals use tabular figures.

## Layout

The calendar and Star Club share a centered column up to 928 px wide, including 34 px side padding. The agenda shows seven dated rows. Each row aligns the date, event times, and event titles, with titles wrapping as needed. Star Club uses four equal profile columns, with the round deadline and **Add person** above the cards and the result and **Activity** below.

At 570 px and below, the page gutters, agenda columns, portraits, and star sticker tighten. Star Club switches to two profile columns. At 365 px and below, the range and arrows can wrap below the calendar title.

## Elevation & Depth

Pastel surfaces and fine borders distinguish panels and cards. Decorative rings sit behind the masthead date and time. A translucent purple backdrop separates dialogs from the board. After a correct answer, a gold star flies from the portrait into the collection and scatters small sparks. The landing highlight and confirmation toast also work with reduced motion.

## Shapes

Panels and controls use gently rounded rectangles, with a circular Settings button. Circular portraits use a 3 px member-colored ring and a light inset. A member’s initial appears when a photo is unavailable, and the ring color stays with the profile across edits.

## Components

### Weekly calendar

The default agenda starts today and displays seven consecutive days, each with a date and all of its events. Every row leads with its weekday. Today and Tomorrow appear beside the date as secondary labels. A consistent weekday column and aligned times let readers scan from the day to its plans. Empty days say “No plans.” The arrows move seven days, and **Back to today** restores the rolling window.

### Star Club

The Star Club header invites people to tap a portrait and pairs that instruction with the decorative star sticker. Each card shows the portrait, name, ten star slots, and the exact current-round count. Tapping the portrait opens a multiplication question with a dedicated number keypad. A correct answer adds one star.

The round ends Sundays at 20:00 in the household’s time zone. The trophy row shows the previous round’s winner or all tied winners, along with the winning score, while current totals start fresh. **Activity** shows recent awards and lets users undo awards from the current round.

### Profile photos

The add and edit forms pair the circular preview with **Take photo** and **Choose photo**. Selecting a person’s name on the board opens their profile.

### Controls and forms

Settings, week arrows, dialog close, standard buttons, inputs, and portrait actions use 44 px minimum tap heights or fixed dimensions. The number keypad uses 56 px keys on the portrait iPad. Keyboard focus uses a visible 2 px outline with space around the control.
