export type RecipeCategory =
	| "breakfast"
	| "soup"
	| "main"
	| "salad"
	| "snack"
	| "dessert"
	| "drink"
	| "baking";

export const CATEGORY_LABELS: Record<RecipeCategory, string> = {
	breakfast: "Сніданки",
	soup: "Супи",
	main: "Основні страви",
	salad: "Салати",
	snack: "Закуски",
	dessert: "Десерти",
	drink: "Напої",
	baking: "Випічка",
};

export type RecipeDifficulty = "easy" | "medium" | "hard";

export interface Ingredient {
	name: string;
	amount: number | null; // null for "to taste"
	unit: string; // "г", "мл", "шт", "ст. л."
}

export interface RecipeStep {
	text: string;
	image_url?: string;
}

export default interface Recipe {
	id: string;
	author_id: string;
	author_name: string;

	title: string;
	description: string;
	category: RecipeCategory;
	difficulty: RecipeDifficulty;
	image_url: string | null;

	prep_time: number; // minutes
	cook_time: number; // minutes
	servings: number;

	ingredients: Ingredient[];
	steps: RecipeStep[];
	tags: string[];

	calories: number | null; // per serving

	created_at: string;
	updated_at: string;
}

// For the "add recipe" form: the database fills in the rest
export type NewRecipe = Omit<
	Recipe,
	"id" | "author_id" | "created_at" | "updated_at"
>;

export const DIFFICULTY_LABELS: Record<RecipeDifficulty, string> = {
	easy: "Легко",
	medium: "Середньо",
	hard: "Складно",
};
