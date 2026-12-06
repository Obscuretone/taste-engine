"""Build the bundled pantry recipes and their per-serving nutrition estimates."""

import json
from math import isfinite
from pathlib import Path


def pantry_script(directory):
    source = json.loads((directory / "pantry-recipes.json").read_text())
    profiles = json.loads((directory / "pantry-ingredient-nutrients.json").read_text())
    servings = source["servings"]
    nutrients = profiles["nutrients"]
    foods = profiles["valuesPer100g"]

    def recipe_details(recipe):
        weights = recipe["ingredients"]
        totals = dict.fromkeys(nutrients, 0.0)
        ingredients = []
        for name, grams in weights.items():
            if not isinstance(grams, int) or grams <= 0:
                raise ValueError(f"Invalid weight for {name}: {grams!r}")
            ingredients.append({"name": name, "measure": f"{grams} g"})
            for nutrient, amount in zip(nutrients, foods[name], strict=True):
                if not isfinite(amount) or amount < 0:
                    raise ValueError(f"Invalid {nutrient} value for {name}: {amount!r}")
                totals[nutrient] += grams * amount / 100

        return {
            "servings": servings,
            "ingredients": ingredients,
            "instructions": recipe["instructions"],
            "nutrition": {
                nutrient: round(value / servings, 4) for nutrient, value in totals.items()
            },
        }

    starters = {
        recipe_id: recipe_details(recipe) for recipe_id, recipe in source["starters"].items()
    }
    dinners = [
        {
            "id": recipe["id"],
            "name": recipe["name"],
            "minutes": recipe["minutes"],
            "tags": recipe["tags"],
            "ingredients": ", ".join(list(recipe["ingredients"])[:4]),
            "recipe": recipe_details(recipe),
        }
        for recipe in source["dinners"]
    ]
    return (
        f"const starterRecipeDetails = {json.dumps(starters, ensure_ascii=False, indent=2)};\n"
        f"const pantryDinners = {json.dumps(dinners, ensure_ascii=False, indent=2)};"
    )


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    directory = root / "data"
    sheets = json.loads((directory / "pantry-photo-sheets.json").read_text())
    for name in sheets:
        if not (root / "public/recipe-photos" / name).is_file():
            raise FileNotFoundError(name)
    script = pantry_script(directory)
    script += f"\nconst pantryPhotoSheets = {json.dumps(sheets, indent=2)};\n"
    (root / "public/recipes.js").write_text(script)
