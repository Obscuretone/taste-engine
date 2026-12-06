"use strict";

const starterMeals = [
  {id: "lemon", name: "Lemon chickpea skillet", minutes: 25, tags: ["vegetarian", "one pan", "bright"],
    idea: "Brown chickpeas with zucchini and garlic. Finish with lemon and parsley.", ingredients: "Chickpeas, zucchini, garlic, lemon, parsley"},
  {id: "turkey", name: "Turkey pita with yogurt", minutes: 20, tags: ["poultry", "quick", "bright"],
    idea: "Brown seasoned turkey, then tuck it into pita with cucumber and lemon yogurt.", ingredients: "Ground turkey, pita, cucumber, yogurt, lemon"},
  {id: "paprika", name: "Paprika bean tray bake", minutes: 35, tags: ["vegetarian", "one pan", "smoky"],
    idea: "Roast white beans and peppers with smoked paprika. Serve with crusty bread.", ingredients: "White beans, peppers, smoked paprika, bread"},
  {id: "ginger", name: "Ginger chicken rice bowls", minutes: 30, tags: ["poultry", "ginger", "meal prep"],
    idea: "Sauté ginger chicken and snap peas, then serve over rice with sesame.", ingredients: "Chicken, ginger, snap peas, rice, sesame"},
  {id: "lentils", name: "Herby lentil tabbouleh", minutes: 20, tags: ["vegetarian", "quick", "bright"],
    idea: "Toss cooked lentils with chopped parsley, tomatoes, cucumber and lemon.", ingredients: "Lentils, parsley, tomatoes, cucumber, lemon"},
  {id: "tofu", name: "Miso tofu and broccoli", minutes: 30, tags: ["vegetarian", "one pan", "ginger"],
    idea: "Roast tofu and broccoli with a ginger-miso glaze. Serve over rice.", ingredients: "Tofu, broccoli, ginger, miso, rice"},
  {id: "smoky", name: "Smoky chicken wraps", minutes: 25, tags: ["poultry", "quick", "smoky"],
    idea: "Pan-sear paprika chicken strips and roll with cabbage and lime yogurt.", ingredients: "Chicken, smoked paprika, wraps, cabbage, lime, yogurt"},
  {id: "eggs", name: "Tomato and feta eggs", minutes: 25, tags: ["vegetarian", "one pan", "quick"],
    idea: "Simmer cherry tomatoes, crack in eggs and cover. Finish with feta.", ingredients: "Cherry tomatoes, eggs, feta, olive oil, bread"},
  {id: "soba", name: "Sesame soba lunch jars", minutes: 30, tags: ["vegetarian", "ginger", "meal prep"],
    idea: "Toss chilled soba with edamame and cabbage. Pack ginger dressing separately.", ingredients: "Soba, edamame, cabbage, sesame, ginger"},
  {id: "broth", name: "Lemony chicken and orzo", minutes: 35, tags: ["poultry", "one pan", "bright"],
    idea: "Simmer chicken and orzo in broth. Fold in spinach and finish with lemon.", ingredients: "Chicken, orzo, broth, spinach, lemon"}
];

const photos = {
  lemon: "/recipe-photos/lemon.webp",
  turkey: "/recipe-photos/turkey.webp",
  paprika: "/recipe-photos/paprika.webp",
  ginger: "/recipe-photos/ginger.webp",
  lentils: "/recipe-photos/lentils.webp",
  tofu: "/recipe-photos/tofu.webp",
  smoky: "/recipe-photos/smoky.webp",
  eggs: "/recipe-photos/eggs.webp",
  soba: "/recipe-photos/soba.webp",
  broth: "/recipe-photos/broth.webp"
};

const generatedPhotos = new Map(Object.entries(pantryPhotoSheets).flatMap(([file, ids]) =>
  ids.map((id, tile) => [id, {file, tile}])
));
const aiPhotoCaption = '<span class="meal-photo-caption">AI-generated illustration</span>';

function mealPhoto(meal, lazy = false) {
  const alt = escapeHtml(meal.name);
  const loading = lazy ? ' loading="lazy"' : "";
  if (meal.photo) {
    return `<img class="meal-photo" src="${escapeHtml(meal.photo)}" alt="${alt}"
      width="720" height="450" draggable="false"${loading}>`;
  }
  const generated = generatedPhotos.get(meal.id);
  if (generated) {
    return `<span class="meal-photo meal-photo-frame">
      <span class="meal-photo-viewport">
        <span class="meal-photo-tile meal-photo-tile-${generated.tile}">
          <img class="meal-photo-sheet" src="/recipe-photos/${escapeHtml(generated.file)}"
            alt="${alt}" width="1536" height="1024" draggable="false"${loading}>
        </span>
      </span>${aiPhotoCaption}
    </span>`;
  }
  if (Object.hasOwn(photos, meal.id)) {
    return `<span class="meal-photo meal-photo-frame">
      <img class="meal-photo-original" src="${escapeHtml(photos[meal.id])}" alt="${alt}"
        width="720" height="450" draggable="false"${loading}>${aiPhotoCaption}
    </span>`;
  }
  return "";
}

const recipeNutrients = [
  ["calories", "Calories", "kcal"],
  ["protein", "Protein", "g"],
  ["carbohydrate", "Carbohydrate", "g"],
  ["fat", "Fat", "g"],
  ["fibre", "Fibre", "g"],
  ["calcium", "Calcium", "mg"],
  ["iron", "Iron", "mg"],
  ["potassium", "Potassium", "mg"],
  ["sodium", "Sodium", "mg"],
  ["vitaminC", "Vitamin C", "mg"],
  ["vitaminD", "Vitamin D", "µg"],
  ["vitaminB12", "Vitamin B12", "µg"],
  ["folate", "Folate", "µg"],
  ["vitaminA", "Vitamin A", "µg RAE"],
  ["magnesium", "Magnesium", "mg"],
];
const nutrientAmount = new Intl.NumberFormat(undefined, {maximumFractionDigits: 1});

function renderRecipeNutrition(nutrition) {
  const values = recipeNutrients.filter(([key]) => Number.isFinite(nutrition?.[key]) && nutrition[key] >= 0);
  if (!values.length) return '<p class="muted">Nutrition estimates unavailable.</p>';

  return `
    <h3>Nutrition per serving</h3>
    <p class="muted">Estimated from recipe ingredients.</p>
    <dl class="recipe-nutrition">${values.map(([key, label, unit]) => {
      const amount = key === "calories" ? Math.round(nutrition[key]) : nutrition[key];
      return `<div><dt>${label}</dt><dd>${nutrientAmount.format(amount)} ${unit}</dd></div>`;
    }).join("")}</dl>`;
}

const catalogKeyPrefix = "taste-engine-recipes-v1";
let catalogKey;
const recipeLetters = [...new Set("csbmpabcdefghijklmnopqrstuvwxyz")];
const recipeBatchSize = 8;
const mixRevision = 2;
const recipeRescanInterval = 24 * 60 * 60 * 1000;
const mealTypes = {
  Beef: "beef", Breakfast: "breakfast", Chicken: "poultry", Goat: "goat",
  Lamb: "lamb", Miscellaneous: "mixed", Pasta: "pasta", Pork: "pork",
  Seafood: "seafood", Vegan: "vegetarian", Vegetarian: "vegetarian"
};
const ui = Object.fromEntries([
  "discover", "saved", "shopping", "view", "intro", "count", "status", "storage", "reset"
].map(id => [id, document.getElementById(id)]));
ui.calendar = document.getElementById("calendar-nav");
const viewHashes = new Map([["#saved", "saved"], ["#shopping", "shopping"], ["#calendar", "calendar"]]);
const viewFromHash = () => viewHashes.get(location.hash) ?? "discover";
let activeView = viewFromHash();
let state = Object.create(null);
let account = null;
let busy = false;
let refillTask;
let refillFailed = false;
const grocerySelection = new Set();
let catalog;
const pantryRecipeIds = new Set([
  ...Object.keys(starterRecipeDetails), ...pantryDinners.map(meal => meal.id)
]);
const meals = [
  ...pantryDinners,
  ...starterMeals.map(meal => Object.hasOwn(starterRecipeDetails, meal.id)
    ? {...meal, recipe: starterRecipeDetails[meal.id]}
    : meal)
];
const queuedRecipeIds = new Set();

async function accountRequest(data) {
  const response = await fetch("/api/state.php", {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
    ...(data ? {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({...data, scope: account.scope})
    } : {})
  });
  if (!response.ok) {
    const error = new Error("Taste storage request failed");
    error.status = response.status;
    throw error;
  }
  return response.json();
}

function applyAccount(payload) {
  account = payload;
  state = Object.create(null);
  for (const {id, entry, recipe} of payload.meals) {
    state[id] = entry;
    if (recipe && !meals.some(meal => meal.id === id)) meals.push({...recipe, id});
  }
}

function setBusy(value) {
  busy = value;
  ui.reset.disabled = value || !account;
  for (const button of ui.view.querySelectorAll("[data-calendar-write], [data-unmatch]")) button.disabled = value;
}

async function connectAccount() {
  setBusy(true);
  try {
    const payload = await accountRequest();
    catalogKey = catalogKeyPrefix + ":" + payload.scope;
    catalog = loadCatalog();
    meals.push(...catalog.meals);
    for (const id of catalog.queued) queuedRecipeIds.add(id);
    applyAccount(payload);
    ui.calendar.hidden = false;
    if (catalog.mixRevision !== mixRevision) {
      for (const meal of catalog.meals) meal.mix = Math.random();
      catalog.queued = catalog.queued.filter(id => state[id]);
      queuedRecipeIds.clear();
      for (const id of catalog.queued) queuedRecipeIds.add(id);
      catalog.mixRevision = mixRevision;
      saveCatalog();
    }
    render("");
  } catch (error) {
    const signedOut = error.status === 401 || error.status === 403;
    const action = signedOut
      ? '<a href="/">Sign in again</a>'
      : '<button class="primary" id="retry-storage">Try again</button>';
    ui.view.innerHTML = '<section class="panel"><h2>Couldn’t load your account</h2>' + action + '</section>';
    document.getElementById("retry-storage")?.addEventListener("click", () => location.reload());
    message(signedOut ? "Your Taste sign-in needs to be renewed." : "Recipe storage is temporarily unavailable.");
  } finally {
    setBusy(false);
  }
}

async function writeAccount(operation) {
  if (!account || busy) return;
  setBusy(true);
  message("Saving…");
  try {
    await operation();
  } catch (error) {
    if (error.status === 409) {
      try {
        const latest = await accountRequest();
        if (latest.scope !== account.scope) {
          location.reload();
          return;
        }
        applyAccount(latest);
        render("Your choices changed in another browser. Review them and try again.");
        return;
      } catch {
        // Keep the last confirmed view if reloading also fails.
      }
    }
    message(error.status === 401 || error.status === 403
      ? "Your session ended. Reload Taste to sign in again."
      : "Couldn’t confirm the change. Try again.");
  } finally {
    setBusy(false);
  }
}

async function saveFeedback(meal, fields, confirmation) {
  await writeAccount(async () => {
    const result = await accountRequest({id: meal.id, generation: account.generation, ...fields});
    state[meal.id] = result.entry;
    message(confirmation + meal.name + ".");
  });
}

async function unmatchRecipe(meal) {
  await writeAccount(async () => {
    const result = await accountRequest({action: "unmatch", id: meal.id, generation: account.generation});
    state[meal.id] = result.entry;
    grocerySelection.delete(meal.id);
    render("Unmatched " + meal.name + ".");
    ui.saved.focus();
  });
}

function renderShopping() {
  if (!account) {
    ui.view.innerHTML = `<section class="panel"><h2>Shopping lists</h2><p>${busy ? "Loading your lists…" : "Shopping lists are unavailable."}</p></section>`;
    return;
  }
  const lists = account.shoppingLists ?? [];
  if (!lists.length) {
    ui.view.innerHTML = '<section class="panel"><h2>Shopping lists</h2><p>No shopping drafts yet. '
      + 'Build a grocery list from your saved recipes.</p><div><button id="open-groceries">Build grocery list</button></div></section>';
    document.getElementById("open-groceries").addEventListener("click", () => {
      selectView("saved");
      const list = document.getElementById("grocery-list");
      if (list) {
        list.open = true;
        list.querySelector("summary").focus();
      }
    });
    return;
  }
  ui.view.innerHTML = lists.map(({ title, groups }) => `
    <section class="panel">
      <h2>${escapeHtml(title)}</h2>
      ${groups.map(({ name, note, items }) => `
        <h3>${escapeHtml(name)}</h3>
        ${note ? `<p>${escapeHtml(note)}</p>` : ""}
        <ul>${items.map(({ name, amount }) =>
          `<li>${escapeHtml(name)} · <strong>${escapeHtml(amount)}</strong></li>`).join("")}</ul>
      `).join("")}
    </section>
  `).join("");
}

function groceryIngredients(meal) {
  return meal.recipe?.ingredients ?? (meal.ingredients || "").split(",")
    .map(name => name.trim()).filter(Boolean).map(name => ({name, measure: ""}));
}

function renderGroceryList(saved) {
  const selected = saved.filter(meal => grocerySelection.has(meal.id));
  const byIngredient = new Map();
  const missingRecipes = [];
  for (const meal of selected) {
    const ingredients = groceryIngredients(meal);
    if (!ingredients.length) missingRecipes.push(meal.name);
    for (const {name, measure} of ingredients) {
      const key = name.trim().replace(/\s+/g, " ").toLowerCase();
      if (!byIngredient.has(key)) byIngredient.set(key, {name, measures: []});
      byIngredient.get(key).measures.push(measure);
    }
  }
  const lines = [...byIngredient.values()].sort((a, b) => a.name.localeCompare(b.name))
    .map(({name, measures}) => {
      const grams = measures.map(measure => /^(\d+)\s*g$/i.exec(measure));
      const quantity = grams.every(Boolean)
        ? grams.reduce((total, match) => total + Number(match[1]), 0) + " g"
        : measures.map(measure => measure || "quantity unspecified").join(" + ");
      return "• " + name + " — " + quantity;
    });
  const output = document.getElementById("grocery-output");
  output.textContent = [
    ...lines,
    ...missingRecipes.map(name => "Ingredients unavailable for " + name + ".")
  ].join("\n");
  output.hidden = !selected.length;
  document.getElementById("copy-groceries").disabled = !selected.length;
  document.getElementById("download-groceries").disabled = !selected.length;
}

function wireGroceries(saved) {
  for (const choice of ui.view.querySelectorAll("[data-grocery]")) {
    choice.addEventListener("change", () => {
      if (choice.checked) grocerySelection.add(choice.value);
      else grocerySelection.delete(choice.value);
      renderGroceryList(saved);
    });
  }
  document.getElementById("copy-groceries").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById("grocery-output").textContent);
      message("Grocery list copied.");
    } catch {
      message("Clipboard unavailable. Use Download list.");
    }
  });
  document.getElementById("download-groceries").addEventListener("click", () => {
    const text = document.getElementById("grocery-output").textContent;
    const url = URL.createObjectURL(new Blob([text + "\n"], {type: "text/plain;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = "taste-groceries.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  renderGroceryList(saved);
}

const mealSlots = new Map([
  ["breakfast", "Breakfast"], ["brunch", "Brunch"], ["lunch", "Lunch"], ["dinner", "Dinner"]
]);
const dayLabel = new Intl.DateTimeFormat(undefined, {
  weekday: "short", month: "short", day: "numeric", timeZone: "UTC"
});
const weekLabel = new Intl.DateTimeFormat(undefined, {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC"
});
const today = new Date();
const calendarToday = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
let calendarWeek = weekOf(calendarToday);
let calendarEdit = null;

function addDays(date, days) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days));
}

function weekOf(date) {
  return addDays(date, -((date.getUTCDay() + 6) % 7));
}

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

function renderCalendar() {
  const entries = account.calendar ?? [];
  const date = calendarEdit?.date ?? (weekOf(calendarToday).getTime() === calendarWeek.getTime()
    ? isoDate(calendarToday) : isoDate(calendarWeek));
  const saved = meals.filter(meal => state[meal.id]?.choice === "save")
    .sort((a, b) => a.name.localeCompare(b.name));
  const options = saved.map(meal =>
    `<option value="${escapeHtml(meal.id)}"${calendarEdit?.recipeId === meal.id ? " selected" : ""}>${escapeHtml(meal.name)}</option>`
  ).join("");
  const days = Array.from({length: 7}, (_, offset) => {
    const day = addDays(calendarWeek, offset);
    const dayEntries = entries.filter(entry => entry.date === isoDate(day));
    const rows = dayEntries.map(entry => {
      const label = mealSlots.get(entry.slot);
      return `<li>
        <div><small>${label}</small><strong>${escapeHtml(entry.name)}</strong></div>
        <div class="calendar-row-actions">
          <button type="button" data-calendar-edit="${entry.revision}" aria-label="Edit ${label} on ${dayLabel.format(day)}">Edit</button>
          <button type="button" data-calendar-remove="${entry.revision}" data-calendar-write aria-label="Remove ${label} on ${dayLabel.format(day)}">Remove</button>
        </div>
      </li>`;
    }).join("");
    return `<article class="calendar-day" data-date="${isoDate(day)}">
      <h3><time datetime="${isoDate(day)}"${isoDate(day) === isoDate(calendarToday) ? ' aria-current="date"' : ""}>${dayLabel.format(day)}</time></h3>
      ${rows ? `<ul>${rows}</ul>` : '<p class="muted">No meals planned</p>'}
    </article>`;
  }).join("");

  ui.view.innerHTML = `<section class="panel calendar-panel">
    <div class="calendar-heading">
      <h2>My calendar</h2>
    </div>
    <div class="calendar-week">
      <strong id="calendar-week" tabindex="-1">${weekLabel.formatRange(calendarWeek, addDays(calendarWeek, 6))}</strong>
      <div class="calendar-controls">
        <button id="previous-week" type="button">Previous</button>
        <button id="this-week" type="button">This week</button>
        <button id="next-week" type="button">Next</button>
      </div>
    </div>
    ${saved.length ? `<form id="plan-meal" class="calendar-form">
      <label>Date<input type="date" name="date" min="2000-01-01" max="9999-12-31" value="${date}" required${calendarEdit ? " readonly" : ""}></label>
      <label>Meal<select name="slot"${calendarEdit ? " disabled" : ""}>
        ${[...mealSlots].map(([slot, label]) => `<option value="${slot}"${slot === (calendarEdit?.slot ?? "dinner") ? " selected" : ""}>${label}</option>`).join("")}
      </select></label>
      <label class="calendar-recipe">Saved recipe<select name="recipeId" required>
        <option value="">Choose a recipe</option>${options}
      </select></label>
      <div class="calendar-controls">
        <button type="submit" class="primary" data-calendar-write>${calendarEdit ? "Save change" : "Add meal"}</button>
        ${calendarEdit ? '<button id="cancel-calendar-edit" type="button">Cancel</button>' : ""}
      </div>
    </form>` : '<p>Save a recipe in Discover to add it to your calendar.</p>'}
    <div class="calendar-days">${days}</div>
  </section>`;

  const changeWeek = (day) => {
    calendarEdit = null;
    calendarWeek = weekOf(day);
    renderCalendar();
    document.getElementById("calendar-week").focus();
  };
  document.getElementById("previous-week").addEventListener("click", () => changeWeek(addDays(calendarWeek, -7)));
  document.getElementById("this-week").addEventListener("click", () => changeWeek(calendarToday));
  document.getElementById("next-week").addEventListener("click", () => changeWeek(addDays(calendarWeek, 7)));
  document.getElementById("cancel-calendar-edit")?.addEventListener("click", () => {
    calendarEdit = null;
    renderCalendar();
    document.querySelector("#plan-meal select[name=recipeId]").focus();
  });
  const form = document.getElementById("plan-meal");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = new FormData(form);
    const date = values.get("date");
    const slot = calendarEdit?.slot ?? values.get("slot");
    if (!calendarEdit && entries.some(entry => entry.date === date && entry.slot === slot)) {
      message("That meal is already planned. Use Edit on its calendar entry to change it.");
      calendarWeek = weekOf(new Date(date + "T00:00:00Z"));
      renderCalendar();
      document.querySelector(`.calendar-day[data-date="${date}"] button`)?.focus();
      return;
    }
    changeCalendar("calendar-set", {
      date, slot, recipeId: values.get("recipeId"), revision: calendarEdit?.revision ?? null
    });
  });
  for (const button of ui.view.querySelectorAll("[data-calendar-edit]")) {
    button.disabled = !form;
    button.addEventListener("click", () => {
      calendarEdit = entries.find(entry => entry.revision === button.dataset.calendarEdit);
      renderCalendar();
      document.querySelector("#plan-meal select[name=recipeId]").focus();
    });
  }
  for (const button of ui.view.querySelectorAll("[data-calendar-remove]")) {
    button.addEventListener("click", () => {
      const {date, slot, revision} = entries.find(entry => entry.revision === button.dataset.calendarRemove);
      changeCalendar("calendar-remove", {date, slot, revision});
    });
  }
}

async function changeCalendar(action, fields) {
  await writeAccount(async () => {
    const result = await accountRequest({action, generation: account.generation, ...fields});
    account.calendar = result.calendar;
    calendarEdit = null;
    calendarWeek = weekOf(new Date(fields.date + "T00:00:00Z"));
    if (activeView === "calendar") {
      renderCalendar();
      document.getElementById("calendar-week").focus();
    }
    message(action === "calendar-remove" ? "Meal removed." : "Meal saved to your calendar.");
  });
}

function escapeHtml(value) {
  const entities = {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"};
  return String(value ?? "").replace(/[&<>"']/g, character => entities[character]);
}

function loadCatalog() {
  try {
    const cached = JSON.parse(localStorage.getItem(catalogKey) || "null");
    if (Array.isArray(cached?.meals) && Array.isArray(cached.letters) && Array.isArray(cached.queued)) return cached;
  } catch {
    // A corrupt or unavailable cache can be rebuilt.
  }
  return {meals: [], letters: [], queued: []};
}

function saveCatalog() {
  try {
    localStorage.setItem(catalogKey, JSON.stringify(catalog));
  } catch {
    // The account still retains recipes, feedback, and ingredients.
  }
}

function toRecipe(record) {
  if (!Object.hasOwn(mealTypes, record?.strCategory)) return;
  const type = mealTypes[record.strCategory];
  const text = value => typeof value === "string" ? value.trim() : "";
  const sourceId = text(record.idMeal);
  const name = text(record.strMeal);
  const instructions = text(record.strInstructions);
  const photo = text(record.strMealThumb);
  if (!/^\d+$/.test(sourceId) || !name || !instructions ||
      !/^https:\/\/www\.themealdb\.com\/images\/media\/meals\/[\w.-]+\.(jpg|jpeg|png|webp)$/i.test(photo)) return;
  const ingredients = Array.from({length: 20}, (_, index) => {
    const name = text(record["strIngredient" + (index + 1)]);
    const measure = text(record["strMeasure" + (index + 1)]);
    return name ? {name, measure} : null;
  }).filter(Boolean);
  if (!ingredients.length) return;
  const names = ingredients.map(ingredient => ingredient.name);
  const tags = [type];
  if (names.some(name => /\bginger\b/i.test(name))) tags.push("ginger");
  if (names.some(name => /\b(smok(?:y|ed)|chipotle)\b/i.test(name))) tags.push("smoky");
  if (names.some(name => /\b(lemon|lime)\b/i.test(name))) tags.push("bright");
  const area = text(record.strArea);
  return {
    id: "mealdb-" + sourceId, name, tags, mix: Math.random(), photo: photo + "/medium",
    ingredients: names.slice(0, 5).join(", "),
    recipe: { ingredients, instructions, sourceId },
    cuisine: area === "Unknown" ? "" : area
  };
}

async function fetchRecipePage(letter) {
  const request = new AbortController();
  const timeout = setTimeout(() => request.abort(), 12000);
  try {
    const response = await fetch("https://www.themealdb.com/api/json/v1/1/search.php?f=" + letter, {
      credentials: "omit", referrerPolicy: "no-referrer", signal: request.signal
    });
    if (!response.ok) throw new Error("Recipe request failed");
    const data = await response.json();
    if (!data || !Object.hasOwn(data, "meals") || (data.meals !== null && !Array.isArray(data.meals))) {
      throw new Error("Recipe response was unreadable");
    }
    return (data.meals ?? []).map(toRecipe).filter(Boolean);
  } finally {
    clearTimeout(timeout);
  }
}

function nextRecipeLetter() {
  return recipeLetters.find(letter => !catalog.letters.includes(letter));
}

function stockRecipes() {
  return catalog.meals.filter(meal => !queuedRecipeIds.has(meal.id) && !state[meal.id]);
}

async function refillRecipes() {
  let candidates = stockRecipes();
  while ((candidates.length < recipeBatchSize || catalog.letters.length < 2) && nextRecipeLetter()) {
    const letter = nextRecipeLetter();
    let recipes;
    try {
      recipes = await fetchRecipePage(letter);
    } catch (error) {
      if (!candidates.length) throw error;
      break;
    }
    const known = new Set(catalog.meals.map(meal => meal.id));
    for (const meal of recipes) {
      if (known.has(meal.id)) continue;
      known.add(meal.id);
      catalog.meals.push(meal);
      meals.push(meal);
    }
    catalog.letters.push(letter);
    if (!nextRecipeLetter()) catalog.lastFullScanAt = Date.now();
    saveCatalog();
    candidates = stockRecipes();
  }
  const preferences = tagPreferences(state);
  const next = variedBatch(rankCandidates(candidates, preferences), recentChoices(state));
  for (const meal of next) {
    queuedRecipeIds.add(meal.id);
    catalog.queued.push(meal.id);
  }
  if (next.length) saveCatalog();
  return next.length;
}

function startRefill() {
  if (refillTask) return;
  refillTask = refillRecipes()
    .then(count => {
      if (count && activeView === "discover") message("More recipes are ready.");
    })
    .catch(() => { refillFailed = true; })
    .finally(() => {
      refillTask = undefined;
      if (activeView === "discover") render(ui.status.textContent);
    });
}

function experienceValue(meal, feedback) {
  const taste = (feedback.stars - 3) / 2;
  const repeat = feedback.again ? .5 : -.5;
  const overrun = meal.minutes ? Math.min(1, Math.max(0, (feedback.minutes - meal.minutes) / meal.minutes)) : 0;
  return (taste + repeat - .5 * overrun) / 2;
}

function tagPreferences(history) {
  const tags = new Map();
  function contribute(meal, signal, weight) {
    for (const tag of meal.tags) {
      const tally = tags.get(tag) ?? {signal: 0, weight: 2};
      tally.signal += signal * weight;
      tally.weight += weight;
      tags.set(tag, tally);
    }
  }
  for (const meal of meals) {
    const entry = history[meal.id];
    if (!entry) continue;
    contribute(meal, entry.choice === "save" ? .6 : -.6, 1);
    if (entry.unmatched) continue;
    if (entry.rating) contribute(meal, (entry.rating - 3) / 2, 2);
    if (entry.cooked) contribute(meal, experienceValue(meal, entry.cooked), 4);
  }
  return new Map([...tags].map(([tag, tally]) => [tag, tally.signal / tally.weight]));
}

function rank(history) {
  const available = meals.filter(meal => !history[meal.id] && (!meal.recipe || pantryRecipeIds.has(meal.id) || queuedRecipeIds.has(meal.id)));
  return rankCandidates(available, tagPreferences(history));
}

function rankCandidates(candidates, preferences) {
  return candidates.map(meal => {
    const signals = meal.tags.map(tag => ({tag, value: preferences.get(tag) ?? 0}));
    const score = signals.reduce((total, signal) => total + signal.value, 0) / signals.length;
    const strongest = signals.sort((a, b) => Math.abs(b.value) - Math.abs(a.value))[0];
    return {meal, score, strongest};
  }).sort((a, b) => b.score - a.score);
}

function recentChoices(history) {
  return Object.keys(history)
    .sort((a, b) => (history[a]?.decidedAt ?? 0) - (history[b]?.decidedAt ?? 0))
    .slice(-3)
    .map(id => meals.find(meal => meal.id === id))
    .filter(Boolean);
}

function proteinGroup(meal) {
  const type = meal.tags[0];
  if (type === "poultry") return /\bturkey\b/i.test(meal.name) ? "turkey" : "chicken";
  if (["beef", "goat", "lamb", "pork", "seafood"].includes(type)) return type;
  const ingredients = meal.recipe?.ingredients.map(({name}) => name) ?? (meal.ingredients || "").split(",");
  const groups = [
    ["tofu", /\b(tofu|tempeh|edamame)\b/i],
    ["eggs", /\beggs?\b/i],
    ["lentils", /\blentils?\b/i],
    ["chickpeas", /\bchickpeas?\b/i],
    ["beans", /\b(black|white|kidney|pinto|navy|butter|cannellini) beans?\b/i],
    ["dairy", /\b(skyr|yogurt|yoghurt|cottage cheese|cheddar)\b/i]
  ];
  for (const ingredient of ingredients) {
    const group = groups.find(([, pattern]) => pattern.test(ingredient));
    if (group) return group[0];
  }
  return type;
}

function variedChoice(entries, recent) {
  const last = recent.at(-1);
  const recentGroups = recent.map(proteinGroup);
  const withoutChicken = recentGroups.includes("chicken")
    ? entries.filter(({meal}) => proteinGroup(meal) !== "chicken")
    : entries;
  const candidates = withoutChicken.length ? withoutChicken : entries;
  const otherGroups = candidates.filter(({meal}) => proteinGroup(meal) !== recentGroups.at(-1));
  const byProtein = otherGroups.length ? otherGroups : candidates;
  const otherCuisines = byProtein.filter(({meal}) => meal.cuisine && meal.cuisine !== last?.cuisine);
  const options = last?.cuisine && otherCuisines.length ? otherCuisines : byProtein;
  let best;
  let bestScore = -Infinity;
  for (const entry of options) {
    const {meal, score} = entry;
    const repeatedProtein = recentGroups.filter(group => group === proteinGroup(meal)).length;
    const repeatedCuisine = meal.cuisine ? recent.filter(previous => previous.cuisine === meal.cuisine).length : 0;
    const mixedScore = score + .56 * (meal.mix ?? .5) - .16 * repeatedProtein - .23 * repeatedCuisine;
    if (mixedScore <= bestScore) continue;
    best = entry;
    bestScore = mixedScore;
  }
  return best;
}

function variedBatch(entries, recent) {
  const remaining = [...entries];
  const batch = [];
  const types = new Map();
  while (remaining.length && batch.length < recipeBatchSize) {
    const lessRepresented = remaining.filter(({meal}) => (types.get(proteinGroup(meal)) ?? 0) < 2);
    const pick = variedChoice(lessRepresented.length ? lessRepresented : remaining, [...recent, ...batch].slice(-3));
    batch.push(pick.meal);
    const type = proteinGroup(pick.meal);
    types.set(type, (types.get(type) ?? 0) + 1);
    remaining.splice(remaining.indexOf(pick), 1);
  }
  return batch;
}

function revisit(history) {
  return meals.find(candidate => {
    const pass = history[candidate.id];
    if (pass?.choice !== "pass" || pass.revisited) return false;
    const positiveFeedback = meals.some(meal => {
      const entry = history[meal.id];
      return entry?.choice === "save" && meal.tags.some(tag => candidate.tags.includes(tag)) &&
        (entry.ratingAt > pass.passedAt && entry.rating > 3 ||
         entry.cookedAt > pass.passedAt && experienceValue(meal, entry.cooked) > 0);
    });
    if (!positiveFeedback) return false;
    const otherHistory = {...history};
    delete otherHistory[candidate.id];
    const preferences = tagPreferences(otherHistory);
    const score = candidate.tags.reduce((total, tag) => total + (preferences.get(tag) ?? 0), 0) / candidate.tags.length;
    return score >= .18;
  });
}

function reasonFor(strongest, history) {
  if (Math.abs(strongest.value) < .05) return Object.keys(history).length ? "Still exploring your preferences." : "Starting with a sample meal.";
  return strongest.value > 0 ? "You’ve responded well to " + strongest.tag + " meals." : "Less like your usual picks · " + strongest.tag;
}

function selectView(name) {
  if (!account) return;
  activeView = name;
  const hash = name === "discover" ? "" : "#" + name;
  if (hash !== location.hash) history.replaceState(null, "", location.pathname + location.search + hash);
  render("");
}

async function decide(meal, choice, focusNext = true) {
  await writeAccount(async () => {
    const result = await accountRequest({
      action: "decide", id: meal.id, generation: account.generation, choice, recipe: meal,
      revisited: state[meal.id]?.choice === "pass"
    });
    state[meal.id] = result.entry;
    const status = (choice === "save" ? "Saved " : "Passed on ") + meal.name + ".";
    render(status);
    if (focusNext && activeView === "discover") document.querySelector("#view h2")?.focus({preventScroll: true});
  });
}

function wireSwipe(deck, card, meal) {
  let gesture;
  const threshold = () => Math.min(65, Math.max(43, deck.clientWidth * .14));

  function resetSwipe() {
    gesture = undefined;
    delete card.dataset.grabbed;
    delete card.dataset.swipe;
    delete card.dataset.ready;
    card.style.removeProperty("transform");
  }

  function horizontalTravel(event) {
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (Math.abs(dx) >= 8 && Math.abs(dx) >= Math.abs(dy) * .65) gesture.horizontal = true;
    return dx;
  }

  deck.addEventListener("pointerdown", event => {
    if (gesture || !event.isPrimary || event.button !== 0) return;
    gesture = {id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: false};
    card.dataset.grabbed = "";
    deck.setPointerCapture(event.pointerId);
  });

  deck.addEventListener("pointermove", event => {
    if (event.pointerId !== gesture?.id) return;
    const dx = horizontalTravel(event);
    if (!gesture.horizontal) return;
    card.dataset.swipe = Math.abs(dx) < 8 ? "" : dx < 0 ? "pass" : "save";
    card.dataset.ready = Math.abs(dx) >= threshold();
    const tilt = Math.max(-8, Math.min(8, dx / 25));
    card.style.transform = `translateX(${dx}px) rotate(${tilt}deg)`;
  });

  deck.addEventListener("pointerup", event => {
    if (event.pointerId !== gesture?.id) return;
    const dx = horizontalTravel(event);
    const committed = gesture.horizontal && Math.abs(dx) >= threshold();
    resetSwipe();
    if (committed) decide(meal, dx > 0 ? "save" : "pass", false);
  });

  for (const type of ["pointercancel", "lostpointercapture"]) {
    deck.addEventListener(type, event => {
      if (event.pointerId === gesture?.id) resetSwipe();
    });
  }
}

function renderDiscover() {
  const queue = rank(state);
  const secondLook = queue.length ? undefined : revisit(state);
  if (!queue.length && !secondLook) {
    if (!refillTask && !refillFailed && !nextRecipeLetter() &&
        Date.now() - (catalog.lastFullScanAt ?? 0) >= recipeRescanInterval) {
      catalog.letters = [];
      saveCatalog();
    }
    if (!refillFailed && (refillTask || nextRecipeLetter() || stockRecipes().length)) {
      ui.view.innerHTML = '<section class="panel"><h2 tabindex="-1" role="status">Finding more recipes…</h2></section>';
      startRefill();
      return;
    }
    ui.view.innerHTML = `<section class="panel">
      <h2 tabindex="-1">${refillFailed ? "Couldn’t load recipes" : "You’ve seen all the available recipes"}</h2>
      <div class="actions">
        <button id="retry-recipes" class="primary">${refillFailed ? "Try again" : "Check for new recipes"}</button>
        <button id="open-saved">Open Saved</button>
      </div>
    </section>`;
    document.getElementById("retry-recipes").addEventListener("click", () => {
      if (!refillFailed) {
        catalog.letters = [];
        saveCatalog();
      }
      refillFailed = false;
      render("");
    });
    document.getElementById("open-saved").addEventListener("click", () => selectView("saved"));
    return;
  }
  const recent = queue.length ? recentChoices(state) : [];
  const entry = recent.length ? variedChoice(queue, recent) : queue[0];
  const meal = secondLook ?? entry.meal;
  const remaining = secondLook ? "Second look" : queue.length + " to view";
  const reason = secondLook ? "Since you passed, your feedback on similar meals suggests a second look." : reasonFor(entry.strongest, state);
  const meta = [meal.minutes && meal.minutes + " min", meal.cuisine, ...meal.tags, remaining].filter(Boolean).join(" · ");
  ui.view.innerHTML = `
    <div class="deck">
      <section class="panel" id="card" aria-labelledby="meal-title">
        <div class="card-image">
          ${mealPhoto(meal)}
          <span class="swipe-label save" aria-hidden="true">Save</span>
          <span class="swipe-label pass" aria-hidden="true">Pass</span>
        </div>
        <div class="card-details">
          <p class="meta">${escapeHtml(meta)}</p>
          <h2 id="meal-title" tabindex="-1">${escapeHtml(meal.name)}</h2>
          ${meal.idea ? `<p>${escapeHtml(meal.idea)}</p>` : ""}
          <p class="muted"><small>${escapeHtml(meal.ingredients)}</small></p>
          <p class="reason">${escapeHtml(reason)}</p>
        </div>
      </section>
    </div>
    <div class="actions"><button type="button" id="pass">Pass</button><button type="button" class="primary" id="save">Save</button></div>
    ${recipeDetails(meal, "discover-recipe")}`;
  for (const choice of ["pass", "save"]) {
    document.getElementById(choice).addEventListener("click", event => decide(meal, choice, event.detail === 0));
  }
  wireSwipe(ui.view.querySelector(".deck"), document.getElementById("card"), meal);
}

function recipeDetails(meal, layout = "", controls = "") {
  if (!meal.recipe) return controls;
  const {ingredients, instructions, sourceId, servings, storage, nutrition} = meal.recipe;
  return `
    <details class="recipe ${layout}">
      <summary>View recipe</summary>
      <h3>Ingredients${servings ? ` · ${servings} servings` : ""}</h3>
      <ul>${ingredients.map(({name, measure}) => `<li>${escapeHtml([measure, name].filter(Boolean).join(" "))}</li>`).join("")}</ul>
      ${renderRecipeNutrition(nutrition)}
      <h3>Directions</h3>
      <p class="instructions">${escapeHtml(instructions)}</p>
      ${storage ? `<p class="muted">${escapeHtml(storage)}</p>` : ""}
      ${sourceId ? `<p class="recipe-source"><a href="https://www.themealdb.com/meal/${escapeHtml(sourceId)}" rel="noreferrer">Recipe and photo from TheMealDB</a></p>` : ""}
      ${controls}
    </details>`;
}

function starOptions(selected) {
  return '<option value="">Choose a rating</option>' + [1,2,3,4,5].map(number =>
    `<option value="${number}"${number === selected ? " selected" : ""}>${number} / 5</option>`).join("");
}

function renderSaved() {
  const knownMeals = new Map(meals.map(meal => [meal.id, meal]));
  const saved = Object.entries(state).filter(([, entry]) => entry?.choice === "save")
    .sort(([, a], [, b]) => (b.decidedAt || 0) - (a.decidedAt || 0))
    .map(([id]) => knownMeals.get(id) || {id, name: "Saved recipe " + id, ingredients: ""});
  if (!saved.length) {
    ui.view.innerHTML = '<section class="panel"><h2>No saved meals yet</h2><p>Save a meal in Discover to rate it or log a cook.</p></section>';
    return;
  }
  const groceryPanel = `
    <section class="panel">
      <details id="grocery-list">
        <summary>Grocery list</summary>
        <div id="grocery-choices">${saved.map(meal => `
          <label><input type="checkbox" data-grocery value="${escapeHtml(meal.id)}"${grocerySelection.has(meal.id) ? " checked" : ""}>
            ${escapeHtml(meal.name)}</label>`).join("")}</div>
        <p id="grocery-output" hidden></p>
        <div class="actions">
          <button type="button" class="primary" id="copy-groceries" disabled>Copy list</button>
          <button type="button" id="download-groceries" disabled>Download list</button>
        </div>
      </details>
    </section>`;
  ui.view.innerHTML = groceryPanel + saved.map(meal => {
    const {rating, cooked} = state[meal.id];
    return `
      <section class="panel">
        <div class="saved-meal">
          ${mealPhoto(meal, true)}
          <div>
            <h2>${escapeHtml(meal.name)}</h2>
            <p class="muted">${meal.minutes ? meal.minutes + " min estimated · " : ""}${escapeHtml(meal.ingredients)}</p>
          </div>
        </div>
        ${recipeDetails(meal, "", `
          <div class="actions"><button type="button" id="unmatch-${escapeHtml(meal.id)}" data-unmatch>Unmatch</button></div>
          <p class="muted">Remove this recipe from Saved and future suggestions.</p>
        `)}
        <form id="rating-${escapeHtml(meal.id)}">
          <label>Interest rating<select name="rating" required>${starOptions(rating)}</select></label>
          <button>Save interest rating</button>
        </form>
        <form id="cook-${escapeHtml(meal.id)}">
          <h3>Cooking feedback</h3>
          <label>Taste rating<select name="stars" required>${starOptions(cooked?.stars)}</select></label>
          <label>Actual time in minutes<input name="minutes" required type="number" min="1" max="600" value="${Number.isInteger(cooked?.minutes) ? cooked.minutes : ""}"></label>
          <label>Cook it again?
            <select name="again" required>
              <option value="">Choose an answer</option>
              <option value="yes"${cooked?.again === true ? " selected" : ""}>Yes</option>
              <option value="no"${cooked?.again === false ? " selected" : ""}>No</option>
            </select>
          </label>
          <button class="primary">Save cooking feedback</button>
        </form>
      </section>`;
  }).join("");
  wireGroceries(saved);
  for (const meal of saved) {
    document.getElementById("unmatch-" + meal.id).addEventListener("click", () => unmatchRecipe(meal));
    document.getElementById("rating-" + meal.id).addEventListener("submit", event => {
      event.preventDefault();
      const rating = Number(new FormData(event.currentTarget).get("rating"));
      saveFeedback(meal, {action: "rating", rating}, "Interest rating saved for ");
    });
    document.getElementById("cook-" + meal.id).addEventListener("submit", event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const cooked = {stars: Number(data.get("stars")), minutes: Number(data.get("minutes")), again: data.get("again") === "yes"};
      saveFeedback(meal, {action: "cook", cooked}, "Cooking feedback saved for ");
    });
  }
}

function message(text) {
  ui.status.textContent = text;
  ui.storage.textContent = account ? "Recipe saves sync to your account" : "Recipe storage disconnected";
}

function render(status) {
  ui.count.textContent = Object.values(state).filter(entry => entry?.choice === "save").length;
  for (const view of ["discover", "saved", "shopping", "calendar"]) {
    if (activeView === view) ui[view].setAttribute("aria-current", "page");
    else ui[view].removeAttribute("aria-current");
  }
  ui.intro.textContent = {
    discover: "Swipe right to save, left to pass, or use the buttons.",
    saved: "Rate what looks good and record what you actually cooked.",
    shopping: "Your account’s grocery drafts.",
    calendar: "Plan meals from your saved recipes."
  }[activeView];
  if (activeView === "discover") renderDiscover();
  else if (activeView === "saved") renderSaved();
  else if (activeView === "shopping") renderShopping();
  else renderCalendar();
  message(status);
}

ui.discover.addEventListener("click", () => selectView("discover"));
ui.saved.addEventListener("click", () => selectView("saved"));
ui.shopping.addEventListener("click", () => selectView("shopping"));
window.addEventListener("hashchange", () => selectView(viewFromHash()));
window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
ui.reset.addEventListener("click", async () => {
  if (!Object.keys(state).length || !window.confirm("Clear your saved recipes and feedback on all devices?")) return;
  await writeAccount(async () => {
    const result = await accountRequest({action: "reset", generation: account.generation});
    account.generation = result.generation;
    state = Object.create(null);
    grocerySelection.clear();
    refillFailed = false;
    selectView("discover");
    message("Account feedback cleared.");
  });
});
connectAccount();
