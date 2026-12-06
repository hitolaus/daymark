# Daymark

Daymark displays your family calendar and a weekly star game on a portrait-mounted iPad. It runs on your Raspberry Pi and stores household data locally.

## Start on the Pi

Use a Raspberry Pi with Docker Engine and the Docker Compose plugin installed. The packaged image targets 64-bit Raspberry Pi OS (`aarch64`). On the same network as the Pi, use the iPad’s Safari browser to open `http://raspberrypi.local:3000`. Use the Pi’s actual hostname or LAN IP address if it differs.

### Build from the project

Unpack the source archive, open a terminal in the `daymark` folder, and run:

```sh
docker compose up -d --build
```

### Run a prebuilt ARM64 image

If using the separately supplied image archive, copy it to the Pi and run:

```sh
docker load -i daymark-arm64.tar.gz
docker volume create daymark_household
docker run -d --name daymark --restart unless-stopped -p 3000:3000 \
  --mount source=daymark_household,target=/app/data daymark:arm64
```

These are two installation methods. Use one on a given port. Initial setup starts with an empty household. The container runs as an unprivileged user and keeps profiles, photos, calendar settings, and star history in its persistent Docker volume. Use `docker compose down` without `-v` if you want to stop the app and preserve data. Run only one Daymark instance against a volume.

## Upgrade an existing installation

With Compose, replace the source files in the same project directory and run `docker compose up -d --build`. Keep the project name and its volume.

If you installed with `docker run`, load the new image, run `docker stop daymark` and `docker rm daymark`, then repeat the `docker run` command with the same volume. Removing the container this way preserves the named volume.

## Set up the board

1. Open **Settings** using the gear in the top-right corner. Paste your shared calendar’s iCal subscription address. The Pi refreshes it roughly every five minutes and displays event times in the iPad’s local timezone. The app supports timed, all-day, and recurring events. Only the container contacts your calendar provider, and its subscription address is kept out of the browser state response.
2. Tap **Add person**. Use **Take photo** to request the iPad’s camera picker, or **Choose photo** to use an existing image. Each person’s picture appears in a round frame with its own border color. Tap a person’s name to edit their profile.
3. When someone helps out, tap their portrait and solve the multiplication question on Daymark’s keypad. A correct answer adds one star to their collection. Use **Activity** to undo a star given in the current round.
4. For a full-height launch shortcut, use Safari’s **Share → Add to Home Screen**.

## Look ahead

The calendar shows seven consecutive days starting today, with a weekday on every row and Today and Tomorrow beside their dates. Use the arrows to move by a week or **Back to today** to return to the rolling view.

## Weekly winners

Sunday at 20:00 in your household’s time zone, Daymark shows the winner and starts everyone back at zero. Ties share the win. If nobody earned a star, the round has no winner. The previous result remains visible through the next round, and recent stars remain in Activity.

The household time zone is saved from the awarding device when the first star is given. To set it explicitly, set `DAYMARK_TIME_ZONE` to an IANA name such as `America/New_York` in the Compose directory’s `.env` file, or pass `-e DAYMARK_TIME_ZONE=America/New_York` to `docker run`. Keep using the same volume when upgrading. Existing profiles and calendars carry over, and the star game starts with its own scores.

For Google Calendar, find **Secret address in iCal format** in the calendar’s integration settings, if your account permits it. Apple Calendar can generate a link using **Public Calendar**. That gives read access to anyone who has the link, so use it only if that sharing setting suits your family. Treat iCal URLs as private. Keep Daymark on your trusted home network because devices that can reach it can update the board.

## Development

Use Node.js 22 or newer. Run `npm ci` and `npm start`. To enable synthetic calendar events, portraits, and stars, run `DAYMARK_DEMO=1 DATA_DIR=/tmp/daymark-demo npm start`. The demo portraits depict fictional people and were generated for this example. The Star Club sticker is also generated artwork. Fraunces and Manrope are supplied with their SIL Open Font Licenses in `public/`.
