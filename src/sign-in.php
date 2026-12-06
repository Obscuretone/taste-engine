<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sign in · Taste Engine</title>
<link rel="stylesheet" href="/app.css">
</head>
<body class="sign-in">
  <h1>Taste Engine</h1>
  <main class="panel">
    <h2>Sign in</h2>
    <?php if ($error !== ''): ?>
    <p class="error" role="alert"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></p>
    <?php endif; ?>
    <form action="/index.php" method="post">
      <input type="hidden" name="action" value="sign-in">
      <input type="hidden" name="csrf" value="<?= $csrf ?>">
      <label>Username <input name="username" autocomplete="username" autocapitalize="none" required></label>
      <label>Password <input type="password" name="password" autocomplete="current-password" required></label>
      <button class="primary" type="submit">Sign in</button>
    </form>
  </main>
</body>
</html>
