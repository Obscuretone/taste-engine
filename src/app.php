<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Taste Engine</title>
<link rel="stylesheet" href="/app.css">
</head>
<body>
<header>
  <h1>Taste Engine</h1>
  <nav aria-label="Views">
    <button type="button" id="discover" aria-current="page">Discover</button>
    <button type="button" id="saved">Saved <span id="count">0</span></button>
    <button type="button" id="shopping">Shopping lists</button>
    <a class="calendar-link" id="calendar-nav" href="/#calendar" hidden>Calendar</a>
  </nav>
</header>
<p id="intro" class="subtitle">Swipe right to save, left to pass, or use the buttons.</p>
<main id="view"><section class="panel"><h2>Loading recipes…</h2></section></main>
<p id="status" role="status"></p>
<footer>
  <small id="storage">Connecting to recipe storage…</small>
  <button type="button" id="reset" disabled>Reset account feedback</button>
  <form class="sign-out" action="/index.php" method="post">
    <input type="hidden" name="action" value="sign-out">
    <input type="hidden" name="csrf" value="<?= $csrf ?>">
    <button type="submit">Sign out</button>
  </form>
</footer>
<script src="/recipes.js" defer></script>
<script src="/app.js" defer></script>
</body>
</html>
