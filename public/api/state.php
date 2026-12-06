<?php
declare(strict_types=1);

require dirname(__DIR__, 2) . '/src/bootstrap.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');

function respond(array $data, int $status = 200): never {
    http_response_code($status);
    echo json_encode($data, JSON_THROW_ON_ERROR | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function objectValue(mixed $value): array {
    return is_array($value) ? $value : [];
}

function boundedText(mixed $value, int $max): string {
    return is_string($value) && strlen($value) <= $max ? trim($value) : '';
}

function boundedInt(mixed $value, int $min, int $max): ?int {
    return is_int($value) && $value >= $min && $value <= $max ? $value : null;
}

function recipeId(mixed $value): string {
    return is_string($value) && preg_match('/^[a-z0-9][a-z0-9-]{0,119}$/D', $value)
        ? $value : '';
}

function recipeNutrition(mixed $value): array {
    $value = objectValue($value);
    $nutrition = [];
    foreach (['calories', 'protein', 'carbohydrate', 'fat', 'fibre', 'calcium', 'iron',
              'potassium', 'sodium', 'vitaminC', 'vitaminD', 'vitaminB12', 'folate', 'vitaminA',
              'magnesium'] as $field) {
        $amount = $value[$field] ?? null;
        if ((is_int($amount) || is_float($amount)) && is_finite((float) $amount)
                && $amount >= 0 && $amount <= 100000) {
            $nutrition[$field] = $amount;
        }
    }
    return $nutrition;
}

function recipeSnapshot(mixed $value): ?array {
    $recipe = objectValue($value);
    $name = boundedText($recipe['name'] ?? null, 500);
    if ($name === '') {
        return null;
    }
    $snapshot = [
        'name' => $name,
        'tags' => [],
        'ingredients' => boundedText($recipe['ingredients'] ?? null, 2000),
    ];
    foreach (array_slice(objectValue($recipe['tags'] ?? null), 0, 24) as $tag) {
        $tag = boundedText($tag, 100);
        if ($tag !== '') {
            $snapshot['tags'][] = $tag;
        }
    }
    foreach (['cuisine', 'idea', 'date'] as $field) {
        $text = boundedText($recipe[$field] ?? null, 3000);
        if ($text !== '') {
            $snapshot[$field] = $text;
        }
    }
    $minutes = boundedInt($recipe['minutes'] ?? null, 1, 1440);
    if ($minutes !== null) {
        $snapshot['minutes'] = $minutes;
    }
    $photo = boundedText($recipe['photo'] ?? null, 500);
    if (preg_match('~^https://www\.themealdb\.com/images/media/meals/[\w.-]+\.(?:jpg|jpeg|png|webp)(?:/medium)?$~iD', $photo)) {
        $snapshot['photo'] = $photo;
    }

    $details = objectValue($recipe['recipe'] ?? null);
    $ingredients = [];
    foreach (array_slice(objectValue($details['ingredients'] ?? null), 0, 50) as $ingredient) {
        $ingredient = objectValue($ingredient);
        $ingredientName = boundedText($ingredient['name'] ?? null, 500);
        if ($ingredientName !== '') {
            $ingredients[] = [
                'name' => $ingredientName,
                'measure' => boundedText($ingredient['measure'] ?? null, 300),
            ];
        }
    }
    if ($ingredients) {
        $snapshot['recipe'] = [
            'ingredients' => $ingredients,
            'instructions' => boundedText($details['instructions'] ?? null, 45000),
            'storage' => boundedText($details['storage'] ?? null, 4000),
        ];
        $servings = boundedInt($details['servings'] ?? null, 1, 1000);
        if ($servings !== null) {
            $snapshot['recipe']['servings'] = $servings;
        }
        $nutrition = recipeNutrition($details['nutrition'] ?? null);
        if ($nutrition) {
            $snapshot['recipe']['nutrition'] = $nutrition;
        }
        $source = boundedText($details['sourceId'] ?? null, 40);
        if (ctype_digit($source)) {
            $snapshot['recipe']['sourceId'] = $source;
        }
    }
    return $snapshot;
}

function cookingFeedback(mixed $value): ?array {
    $value = objectValue($value);
    $stars = boundedInt($value['stars'] ?? null, 1, 5);
    $minutes = boundedInt($value['minutes'] ?? null, 1, 600);
    $again = $value['again'] ?? null;
    return $stars !== null && $minutes !== null && is_bool($again)
        ? ['stars' => $stars, 'minutes' => $minutes, 'again' => $again] : null;
}

function encode(mixed $value): string {
    return json_encode($value, JSON_THROW_ON_ERROR);
}

function fetchMeals(PDO $db, string $account): array {
    $query = $db->prepare('SELECT recipe_id, feedback, recipe FROM meals WHERE account_id = ? ORDER BY recipe_id');
    $query->execute([$account]);
    $meals = [];
    foreach ($query as $row) {
        $meals[] = [
            'id' => $row['recipe_id'],
            'entry' => json_decode($row['feedback'], true, flags: JSON_THROW_ON_ERROR),
            'recipe' => $row['recipe'] === null ? null : json_decode($row['recipe'], true, flags: JSON_THROW_ON_ERROR),
        ];
    }
    return $meals;
}

function fetchCalendar(PDO $db, string $account): array {
    $query = $db->prepare('SELECT meal_date AS date, slot, recipe_id AS recipeId,
                                 recipe_name AS name, revision
                           FROM calendar_slots WHERE account_id = ? ORDER BY meal_date, slot');
    $query->execute([$account]);
    return $query->fetchAll();
}

function changeCalendarSlot(PDO $db, string $account, string $action, array $data): void {
    $date = $data['date'] ?? null;
    $slot = $data['slot'] ?? null;
    $revision = $data['revision'] ?? null;
    $recipeId = recipeId($data['recipeId'] ?? null);
    if (!is_string($date) || !preg_match('/^([2-9][0-9]{3})-([0-9]{2})-([0-9]{2})$/D', $date, $parts) ||
        !checkdate((int) $parts[2], (int) $parts[3], (int) $parts[1]) ||
        !in_array($slot, ['breakfast', 'brunch', 'lunch', 'dinner'], true) ||
        ($revision !== null && (!is_string($revision) || !preg_match('/^[0-9a-f]{32}$/D', $revision))) ||
        ($action === 'calendar-remove' ? $revision === null : $recipeId === '')) {
        $db->rollBack();
        respond(['error' => 'calendar-slot'], 400);
    }

    $key = [$account, $date, $slot];
    $query = $db->prepare('SELECT revision FROM calendar_slots WHERE account_id = ? AND meal_date = ? AND slot = ?');
    $query->execute($key);
    $previous = $query->fetchColumn();
    if (($previous === false ? null : $previous) !== $revision) {
        $db->rollBack();
        respond(['error' => 'calendar-changed'], 409);
    }
    if ($action === 'calendar-remove') {
        $query = $db->prepare('DELETE FROM calendar_slots WHERE account_id = ? AND meal_date = ? AND slot = ?');
        $query->execute($key);
        return;
    }

    $query = $db->prepare('SELECT feedback, recipe FROM meals WHERE account_id = ? AND recipe_id = ?');
    $query->execute([$account, $recipeId]);
    $saved = $query->fetch();
    $feedback = $saved ? json_decode($saved['feedback'], true, flags: JSON_THROW_ON_ERROR) : [];
    if (($feedback['choice'] ?? null) !== 'save') {
        $db->rollBack();
        respond(['error' => 'recipe-not-saved'], 409);
    }
    $recipe = $saved['recipe'] === null ? [] : json_decode($saved['recipe'], true, flags: JSON_THROW_ON_ERROR);
    $name = $recipe['name'] ?? "Saved recipe " . $recipeId;
    $query = $db->prepare(
        'INSERT INTO calendar_slots (account_id, meal_date, slot, recipe_id, recipe_name, revision)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (account_id, meal_date, slot) DO UPDATE SET recipe_id = excluded.recipe_id,
             recipe_name = excluded.recipe_name, revision = excluded.revision'
    );
    $query->execute([...$key, $recipeId, $name, bin2hex(random_bytes(16))]);
}

startTasteSession();
$account = $_SESSION['account'] ?? null;
session_write_close();
if ($account === null) {
    respond(['error' => 'sign-in'], 401);
}
$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($method !== 'GET' && $method !== 'POST') {
    header('Allow: GET, POST');
    respond(['error' => 'method'], 405);
}

try {
    $db = db();
    if ($method === 'GET') {
        $db->beginTransaction();
        $query = $db->prepare('SELECT generation FROM accounts WHERE account_id = ?');
        $query->execute([$account]);
        $generation = (int) $query->fetchColumn();
        $meals = fetchMeals($db, $account);
        $query = $db->prepare('SELECT draft FROM shopping_lists WHERE account_id = ? ORDER BY list_id DESC');
        $query->execute([$account]);
        $result = ['scope' => $account, 'generation' => $generation, 'meals' => $meals];
        foreach ($query as $row) {
            $result['shoppingLists'][] = json_decode($row['draft'], true, flags: JSON_THROW_ON_ERROR);
        }
        $calendar = fetchCalendar($db, $account);
        if ($calendar) {
            $result['calendar'] = $calendar;
        }
        $db->commit();
        respond($result);
    }

    if (($_SERVER['HTTP_ORIGIN'] ?? '') !== tasteOrigin()) {
        respond(['error' => 'origin'], 403);
    }
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') {
        respond(['error' => 'content-type'], 415);
    }
    try {
        $data = objectValue(json_decode(file_get_contents('php://input'), true, 32, JSON_THROW_ON_ERROR));
    } catch (JsonException) {
        respond(['error' => 'json'], 400);
    }
    if (($data['scope'] ?? null) !== $account) {
        respond(['error' => 'account-changed'], 409);
    }
    $action = $data['action'] ?? null;
    $generation = boundedInt($data['generation'] ?? null, 0, PHP_INT_MAX);
    $id = recipeId($data['id'] ?? null);
    $recipe = null;
    $choice = null;
    $rating = null;
    $cooked = null;
    switch ($action) {
        case 'decide':
            $choice = $data['choice'] ?? null;
            $recipe = recipeSnapshot($data['recipe'] ?? null);
            if ($id === '' || $recipe === null || ($choice !== 'save' && $choice !== 'pass')) {
                respond(['error' => 'decision'], 400);
            }
            break;
        case 'unmatch':
            if ($id === '') {
                respond(['error' => 'recipe-id'], 400);
            }
            break;
        case 'rating':
            $rating = boundedInt($data['rating'] ?? null, 1, 5);
            if ($id === '' || $rating === null) {
                respond(['error' => 'rating'], 400);
            }
            break;
        case 'cook':
            $cooked = cookingFeedback($data['cooked'] ?? null);
            if ($id === '' || $cooked === null) {
                respond(['error' => 'cooking-feedback'], 400);
            }
            break;
        case 'reset':
        case 'calendar-set':
        case 'calendar-remove':
            break;
        default:
            respond(['error' => 'action'], 400);
    }

    $db->beginTransaction();
    // Take the SQLite write lock before reading the current generation.
    $query = $db->prepare('INSERT INTO accounts (account_id) VALUES (?)
                           ON CONFLICT (account_id) DO NOTHING');
    $query->execute([$account]);
    $query = $db->prepare('SELECT generation FROM accounts WHERE account_id = ?');
    $query->execute([$account]);
    if ($generation !== (int) $query->fetchColumn()) {
        $db->rollBack();
        respond(['error' => 'account-changed'], 409);
    }

    if ($action === 'calendar-set' || $action === 'calendar-remove') {
        changeCalendarSlot($db, $account, $action, $data);
        $calendar = fetchCalendar($db, $account);
        $db->commit();
        respond(['calendar' => $calendar]);
    }

    if ($action === 'reset') {
        $query = $db->prepare('DELETE FROM meals WHERE account_id = ?');
        $query->execute([$account]);
        $query = $db->prepare('UPDATE accounts SET generation = generation + 1 WHERE account_id = ?');
        $query->execute([$account]);
        $db->commit();
        respond(['generation' => $generation + 1]);
    }

    $query = $db->prepare('SELECT feedback FROM meals WHERE account_id = ? AND recipe_id = ?');
    $query->execute([$account, $id]);
    $saved = $query->fetchColumn();
    $entry = $saved === false ? [] : json_decode($saved, true, flags: JSON_THROW_ON_ERROR);
    $now = (int) floor(microtime(true) * 1000);
    if ($action === 'unmatch') {
        if (($entry['unmatched'] ?? false) === true) {
            $db->commit();
            respond(['entry' => $entry]);
        }
        if (($entry['choice'] ?? null) !== 'save') {
            $db->rollBack();
            respond(['error' => 'recipe-not-saved'], 409);
        }
        $entry['choice'] = 'pass';
        $entry['decidedAt'] = $now;
        $entry['passedAt'] = $now;
        $entry['revisited'] = true;
        $entry['unmatched'] = true;
    } elseif ($action === 'decide') {
        if (($entry['unmatched'] ?? false) === true) {
            $db->rollBack();
            respond(['error' => 'choice-changed'], 409);
        }
        // Retries and a second browser saving the same recipe must retain feedback.
        if (($entry['choice'] ?? null) !== $choice) {
            $entry = ['choice' => $choice, 'decidedAt' => $now];
            if ($choice === 'pass') {
                $entry['passedAt'] = $now;
                $entry['revisited'] = false;
            }
        } elseif ($choice === 'pass' && ($data['revisited'] ?? false) === true) {
            $entry['revisited'] = true;
        }
    } elseif (($entry['choice'] ?? null) !== 'save') {
        $db->rollBack();
        respond(['error' => 'choice-changed'], 409);
    } elseif ($action === 'rating') {
        $entry['rating'] = $rating;
        $entry['ratingAt'] = $now;
    } else {
        $entry['cooked'] = $cooked;
        $entry['cookedAt'] = $now;
    }

    $query = $db->prepare(
        'INSERT INTO meals (account_id, recipe_id, feedback, recipe) VALUES (?, ?, ?, ?)
         ON CONFLICT (account_id, recipe_id) DO UPDATE SET
             feedback = excluded.feedback, recipe = COALESCE(excluded.recipe, meals.recipe)'
    );
    $query->execute([$account, $id, encode($entry), $recipe === null ? null : encode($recipe)]);
    $db->commit();
    respond(['entry' => $entry]);
} catch (Throwable $error) {
    // Avoid logging subjects or recipe contents.
    error_log('Taste storage request failed: ' . get_class($error) . ' ' . $error->getCode());
    respond(['error' => 'storage-unavailable'], 503);
}
