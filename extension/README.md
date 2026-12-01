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
- If the server is not reachable, the extension keeps the link and retries every 15 minutes.

The API URL is `https://api.devendram.com` by default. For local tests, use `http://localhost:<port>`. The manifest allows both.

## Import your old bookmarks

1. Open the extension Options. Save the API URL and the token first.
2. Click Import Chrome bookmarks.
3. The page shows "Imported N, skipped M". Each bookmark keeps the date you added it. Folders and non-web links are skipped.

You can run the import again. A link that is already saved is not saved twice. This needs the API with the `/api/bookmarks/import` endpoint.
