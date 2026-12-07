# Daymark

Daymark displays your family calendar and a weekly star game on a portrait-mounted iPad. It runs on your Raspberry Pi and stores household data locally.

## Start on the Pi

Use a Raspberry Pi with Docker Engine and the Docker Compose plugin installed. The packaged image targets 64-bit Raspberry Pi OS (`aarch64`). On the same network as the Pi, use the iPad’s Safari browser to open `http://raspberrypi.local:3000`. Use the Pi’s actual hostname or LAN IP address if it differs.

### Run the Docker Hub image with Compose

Save `compose.yaml` in `~/daymark` on the Pi. From that directory, create the data folder before starting Daymark. The image runs as UID 1000 and needs write access to this folder.

```sh
mkdir -p data
chmod 700 data
sudo chown 1000:1000 data
docker compose up -d --pull always --wait --wait-timeout 90
```

If Daymark logs `EACCES` while saving `/app/data/household.json.tmp`, run `sudo chown -R 1000:1000 ./data` from the Compose directory on the Pi. This fixes ownership of the bind mount and any files copied into it. Retry the save after changing ownership.

### Run a prebuilt ARM64 image

If using the separately supplied image archive, copy it to the Pi and run:

```sh
docker load -i daymark-arm64.tar.gz
docker volume create daymark_household
docker run -d --name daymark --restart unless-stopped -p 3000:3000 \
  --mount source=daymark_household,target=/app/data daymark:arm64
```

Use one installation method on port 3000. Daymark stores profiles, photos, calendar settings, and star history in `~/daymark/data` with Compose, or in the named volume with `docker run`. An empty data directory starts a new household.

## Upgrade an existing installation

With Compose, run `docker compose up -d --pull always --wait --wait-timeout 90` from `~/daymark`. Keep the existing `data` folder.

If upgrading from the older Compose file that used a named `household` volume, stop Daymark and copy its data into `~/daymark/data` before starting with the new file. Keep the old named volume until you verify that the household appears in the updated app.

If you installed with `docker run`, load the new image, run `docker stop daymark` and `docker rm daymark`, then repeat the `docker run` command with the same volume. Removing the container this way preserves the named volume.

## Set up the board

1. Open **Settings** using the gear in the top-right corner. To connect or replace your calendar, paste its iCal subscription address and choose **Save settings**. Leave the URL blank when changing only the theme. The Pi refreshes it roughly every five minutes and displays event times in the iPad’s local timezone. The app supports timed, all-day, and recurring events. Only the container contacts your calendar provider, and its subscription address is kept out of the browser state response.
2. Tap **Add person**. Use **Take photo** to request the iPad’s camera picker. Each person’s picture appears in a round frame with its own border color. Tap a person’s name to edit their profile or select **Delete profile** to remove their profile, photo, and stars after confirmation.
3. When someone helps out, tap their portrait and solve the multiplication question on Daymark’s keypad. A correct answer adds one star to their collection. Use **Activity** to undo a star given in the current round.
4. On the iPad, open Daymark in Safari and choose **Share → Add to Home Screen**. Leave **Open as Web App** enabled if Safari shows that option, then tap **Add**. Launch Daymark from its Home Screen icon to use it without Safari’s address and tab bars.

Choose **Theme on this device** in **Settings** to switch between Midnight, Plum, Ember, and Rose. The change applies immediately and is saved on the device.

To give a star from a phone, open **Give stars by phone** beside **Settings** on the wall display. Scan the QR code with a phone on the same network, tap a family member’s portrait, and solve the multiplication question. The wall display updates and celebrates the award automatically.

## Look ahead

The calendar shows seven consecutive days starting today, with a weekday on every row and Today and Tomorrow beside their dates. Use the arrows to move by a week or **Back to today** to return to the rolling view.

## Weekly winners

Sunday at 20:00 in your household’s time zone, Daymark shows the winner and starts everyone back at zero. Ties share the win. If nobody earned a star, the round has no winner. The previous result remains visible through the next round, and recent stars remain in Activity.

The household time zone is saved from the awarding device when the first star is given. To set it explicitly, set `DAYMARK_TIME_ZONE` to an IANA name such as `America/New_York` in the Compose directory’s `.env` file, or pass `-e DAYMARK_TIME_ZONE=America/New_York` to `docker run`. Keep using the same volume when upgrading. Existing profiles and calendars carry over, and the star game starts with its own scores.

For Google Calendar, find **Secret address in iCal format** in the calendar’s integration settings, if your account permits it. Apple Calendar can generate a link using **Public Calendar**. That gives read access to anyone who has the link, so use it only if that sharing setting suits your family. Treat iCal URLs as private. Keep Daymark on your trusted home network because devices that can reach it can update the board.

## Development

Use Node.js 22.13+ (on the 22.x line) or Node.js 24+. From the project directory, run the following commands:

```sh
npm ci
npm start
```

Open `http://localhost:5173`. Vite hot-updates styles and reloads the page when needed for frontend changes. Node restarts the API after backend changes, and Vite proxies browser API requests to it. Press Ctrl+C to stop both processes. Development data lives in `data/development` by default.

For sample events, portraits, and stars, run `DAYMARK_DEMO=1 DATA_DIR=/tmp/daymark-demo npm start`. To preview on an iPad on the same trusted network, run `npm start -- --host` and open the network URL Vite prints.

The demo portraits depict fictional people and were generated for this example. The Star Club sticker is also generated artwork. Fraunces and Manrope are supplied with their SIL Open Font Licenses in `public/`.

## GitHub Actions

Branch pushes run `npm run lint` and `npm test`. Publish a GitHub Release with a tag such as `v1.0.0` to build and push `hitolaus/daymark:v1.0.0` for Linux ARM64 and AMD64. Stable releases also update `hitolaus/daymark:latest`. The release workflow uses the `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` GitHub Actions secrets.
