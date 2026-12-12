# The weekly social kit

The kit is seven ready-made posts for Facebook and Instagram, one a day for a week. Every post is made from what the
site already holds. Nothing is posted automatically: you post each one by hand, which takes a few minutes a day.

## Making the kit

On Sunday or Monday, run this in the repository:

    node scripts/social/make-kit.js

That makes the kit for the coming Monday. For another week, give its Monday:

    node scripts/social/make-kit.js --week=2026-12-21

The kit is written to `Documents\epoch-social\<monday>\`, outside the repository.

The Instagram squares are drawn in Edge, with playwright-core from `%LOCALAPPDATA%\epoch-tools\pw` or the folder named
in `EPOCH_PW` (as for the posters). Without it, only the Facebook pictures and the captions are written, and the tool
says so.

## What is in the folder

- **posts.md:** the seven posts in order. Each has a Facebook caption and an Instagram caption, and names its picture.
- **1-…-facebook.jpg to 7-…-facebook.jpg:** the site's own share posters (1200 x 630).
- **1-…-instagram.jpg to 7-…-instagram.jpg:** 1080 x 1080 squares made from the same posters.
- **discord.md:** the week's question for the Debate Room's #controversial-questions, ready to paste.

The week follows a fixed order:

1. Monday: a round anniversary of the week (On This Day).
2. Tuesday: a myth, asked as a question, with its verdict (only myths fit for all ages).
3. Wednesday: the True or False? game.
4. Thursday: a Great Life.
5. Friday: that day's Song of the Day.
6. Saturday: a country's history.
7. Sunday: the newest feature.

## Posting

- **Facebook:** paste the caption and add the picture. The link in the caption is enough: Facebook also shows its own
  preview of the page.
- **Instagram:** post the square with its caption. Instagram does not open links in captions, so put the day's
  "Link for the bio" into the profile's link. That link changes each day.
- Read each caption before posting it. A post on a grim anniversary can be skipped or swapped for something else.

## Seeing what it brought

Every link carries tags: `utm_source=facebook` or `instagram`, `utm_medium=social` and `utm_campaign=kit-<monday>`.

In Google Analytics, go to Reports, then Acquisition, then Traffic acquisition. Set the dimension to Session campaign or
Session source / medium. Each week shows as its own campaign. The Discord question is tagged `utm_source=discord`.
