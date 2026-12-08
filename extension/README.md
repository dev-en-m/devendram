# Gems Bookmarks extension

Saves every Chrome bookmark and every X (Twitter) bookmark to your server.

## Install

1. Open `chrome://extensions`.
2. Turn on Developer mode.
3. Click Load unpacked and choose this `extension/` folder.
4. Open the extension Options. Enter the API URL and the same token as `API_TOKEN` on the server.

## How it works

- Chrome bookmark: the extension saves the link when you press the star.
- X bookmark: the extension saves the tweet link when you click the bookmark button on x.com.
- Items are private by default. Log in on the Gems page of the site to make an item public.
- X bookmarks saved on the phone: when Chrome starts, the extension opens `x.com/i/bookmarks` in a background tab and saves the new links. It stops when a batch has only saved links. It runs at most once every 6 hours. It needs a token and a logged-in x.com in this Chrome profile. The tab closes when the sync ends, or after 10 minutes.
- If the server is not reachable, the extension keeps the link and retries every 15 minutes.

The API URL is `https://api.devendram.com` by default. For local tests, use `http://localhost:<port>`. The manifest allows both.

## Import your old bookmarks

1. Open the extension Options. Save the API URL and the token first.
2. Click Import Chrome bookmarks.
3. The page shows "Imported N, skipped M". Each bookmark keeps the date you added it. Folders and non-web links are skipped.

You can run the import again. A link that is already saved is not saved twice. This needs the API with the `/api/bookmarks/import` endpoint.

### Import your X bookmarks

1. In the Options, click Import X bookmarks. Chrome opens `x.com/i/bookmarks`. X sends that page to `x.com/i/history`, which has the Bookmarks tab. The import works on both addresses.
2. Keep that tab open. The page scrolls by itself. A box in the top right corner shows the progress.
3. The box shows "Done. Imported N, skipped M." at the end.

- The import saves only tweets that show the remove-bookmark button.
- X does not tell the date of a bookmark. Imported X bookmarks get the date of the tweet. A tweet without a date gets today's date.
- To replace the dates of X bookmarks you saved before, run the import again. A saved link gets the older of its two dates.
- The link is valid for 2 minutes after you click the button. If the page does not start, click the button again.
- You can run it again. A link that is already saved is not saved twice.
