CREATE TABLE IF NOT EXISTS users (
    account_id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS login_limits (
    address TEXT PRIMARY KEY,
    attempts INTEGER NOT NULL,
    expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS accounts (
    account_id TEXT PRIMARY KEY REFERENCES users (account_id),
    generation INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS meals (
    account_id TEXT NOT NULL REFERENCES accounts (account_id),
    recipe_id TEXT NOT NULL,
    feedback TEXT NOT NULL,
    recipe TEXT,
    PRIMARY KEY (account_id, recipe_id)
);

CREATE TABLE IF NOT EXISTS shopping_lists (
    account_id TEXT NOT NULL REFERENCES accounts (account_id),
    list_id TEXT NOT NULL,
    draft TEXT NOT NULL,
    PRIMARY KEY (account_id, list_id)
);

CREATE TABLE IF NOT EXISTS calendar_slots (
    account_id TEXT NOT NULL REFERENCES accounts (account_id),
    meal_date TEXT NOT NULL,
    slot TEXT NOT NULL CHECK (slot IN ('breakfast', 'brunch', 'lunch', 'dinner')),
    recipe_id TEXT NOT NULL,
    recipe_name TEXT NOT NULL,
    revision TEXT NOT NULL,
    PRIMARY KEY (account_id, meal_date, slot)
);
