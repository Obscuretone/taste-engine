# Taste Engine

Swipe through recipes, save the ones you want to cook, and turn your saves into a meal calendar or grocery list.

## Run locally

Install PHP 8.2+ with PDO SQLite (SQLite 3.35+) and Python 3.10+. From the repository root:

```sh
python3 bin/build-recipes.py
php bin/create-user.php cook
php -S 127.0.0.1:8080 -t public
```

Open <http://127.0.0.1:8080> and sign in with the username and password printed by the account command. Run the command again with a different username to add a separate account.

The app stores password hashes, saved recipes, feedback, and calendar entries in SQLite. The default `var/` directory also holds session files and is excluded from Git. Recipe data and the build script live in `data/` and `bin/`. Rebuild after changing the bundled recipes.

## Host the app

Serve only `public/` as the document root with a PHP-capable web server. Run the build and user setup as part of installation, give the PHP service access to the private data directory, and set `TASTE_ORIGIN` to the site's HTTPS origin. Set `TASTE_DATA_DIR` to an absolute, writable path outside the document root to store data separately. Use the same data directory settings for the account command and the web server. If using a reverse proxy, configure the web server to pass the client address from the trusted proxy as `REMOTE_ADDR` so sign-in rate limits apply per client.

The bundled nutrition numbers are estimates based on ingredient weights. The illustrations are AI-generated. Discover also fetches additional recipes and photos from [TheMealDB](https://www.themealdb.com/).
