import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import Modal from "../../components/Modal/Modal";
import ImageDropzone from "../../components/ImgDropzone/ImgDropzone";
import { supabase } from "../../lib/supabase";
import type Recipe from "../../types/recipe";
import type {
	Ingredient,
	NewRecipe,
	RecipeCategory,
	RecipeDifficulty,
} from "../../types/recipe";
import { CATEGORY_LABELS } from "../../types/recipe";
import "./styles.scss";
import RecipeCard from "../../components/RecipeCard/RecipeCard";
import XIcon from "../../components/icons/XIcon";

const BUCKET = "recipes";

const DIFFICULTY_LABELS: Record<RecipeDifficulty, string> = {
	easy: "Легко",
	medium: "Середньо",
	hard: "Складно",
};

// Inputs always hold strings; we convert them when saving
const EMPTY_FORM = {
	title: "",
	description: "",
	category: "main" as RecipeCategory,
	difficulty: "easy" as RecipeDifficulty,
	prep_time: "",
	cook_time: "",
	servings: "2",
	calories: "",
	ingredients: "", // one per line: name | amount | unit
	steps: "", // one per line
	tags: "", // comma separated
};

type Form = typeof EMPTY_FORM;

const toLines = (text: string) =>
	text
		.split("\n")
		.map((line) => line.trim())
		.filter(Boolean);

const parseIngredient = (line: string): Ingredient => {
	const [name, amount = "", unit = ""] = line.split("|").map((p) => p.trim());
	const value = Number(amount.replace(",", "."));

	return { name, amount: amount && !Number.isNaN(value) ? value : null, unit };
};

const toForm = (r: Recipe): Form => ({
	title: r.title,
	description: r.description,
	category: r.category,
	difficulty: r.difficulty,
	prep_time: String(r.prep_time),
	cook_time: String(r.cook_time),
	servings: String(r.servings),
	calories: r.calories === null ? "" : String(r.calories),
	ingredients: r.ingredients
		.map((i) => `${i.name} | ${i.amount ?? ""} | ${i.unit}`)
		.join("\n"),
	steps: r.steps.map((s) => s.text).join("\n"),
	tags: r.tags.join(", "),
});

const fetchRecipes = async (): Promise<Recipe[]> => {
	const { data, error } = await supabase
		.from("recipes")
		.select("*")
		.order("created_at", { ascending: false });

	if (error) throw error;
	return data as Recipe[];
};

const fetchFavorites = async (): Promise<string[]> => {
	const { data, error } = await supabase.from("favorites").select("recipe_id");

	if (error) throw error;
	return data.map((row) => row.recipe_id);
};

const uploadImage = async (file: File, userId: string) => {
	const extension = file.name.split(".").pop();
	// Unique name, so two "photo.jpg" files don't collide
	const path = `${userId}/${crypto.randomUUID()}.${extension}`;

	const { error } = await supabase.storage.from(BUCKET).upload(path, file);
	if (error) throw error;

	return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
};

const removeImage = async (url: string | null) => {
	const path = url?.split(`/${BUCKET}/`)[1];
	if (path) await supabase.storage.from(BUCKET).remove([path]);
};

export default function Recipes() {
	const queryClient = useQueryClient();
	const navigate = useNavigate();

	const [user, setUser] = useState<User | null>(null);
	const [form, setForm] = useState<Form>(EMPTY_FORM);
	const [file, setFile] = useState<File | null>(null);
	const [editing, setEditing] = useState<Recipe | null>(null);
	const [formVisible, setFormVisible] = useState(false);
	const [filter, setFilter] = useState("");

	useEffect(() => {
		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((_event, session) => {
			setUser(session?.user ?? null);
		});

		return () => subscription.unsubscribe();
	}, []);

	const previewUrl = useMemo(
		() => (file ? URL.createObjectURL(file) : null),
		[file],
	);

	// Free the memory used by the previous preview
	useEffect(() => {
		return () => {
			if (previewUrl) URL.revokeObjectURL(previewUrl);
		};
	}, [previewUrl]);

	const {
		data: recipes = [],
		isPending,
		error: loadError,
	} = useQuery({ queryKey: ["recipes"], queryFn: fetchRecipes });

	const closeForm = () => {
		setFormVisible(false);
		setEditing(null);
		setForm(EMPTY_FORM);
		setFile(null);
		saveMutation.reset();
	};

	const saveMutation = useMutation({
		mutationFn: async () => {
			if (!user) throw new Error("Спочатку увійдіть в акаунт");

			const imageUrl = file
				? await uploadImage(file, user.id)
				: (editing?.image_url ?? null);

			const recipe: NewRecipe = {
				author_name: user.user_metadata.full_name ?? "Анонім",
				title: form.title.trim(),
				description: form.description.trim(),
				category: form.category,
				difficulty: form.difficulty,
				image_url: imageUrl,
				prep_time: Number(form.prep_time),
				cook_time: Number(form.cook_time),
				servings: Number(form.servings),
				calories: form.calories ? Number(form.calories) : null,
				ingredients: toLines(form.ingredients).map(parseIngredient),
				steps: toLines(form.steps).map((text) => ({ text })),
				tags: form.tags
					.split(",")
					.map((tag) => tag.trim())
					.filter(Boolean),
			};

			const query = editing
				? supabase
						.from("recipes")
						.update({ ...recipe, updated_at: new Date().toISOString() })
						.eq("id", editing.id)
				: supabase.from("recipes").insert(recipe);

			// .single() turns "0 rows changed" into an error
			const { error } = await query.select().single();
			if (error) {
				if (file) await removeImage(imageUrl);
				throw error;
			}

			// Delete the old image only after the new one is saved
			if (file && editing?.image_url) await removeImage(editing.image_url);
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["recipes"] });
			closeForm();
		},
	});

	const deleteMutation = useMutation({
		mutationFn: async (recipe: Recipe) => {
			const { error } = await supabase
				.from("recipes")
				.delete()
				.eq("id", recipe.id)
				.select()
				.single();

			if (error) throw error;
			await removeImage(recipe.image_url);
		},
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["recipes"] }),
	});

	const handleForm = (name: string, value: string) => {
		setForm((prev) => ({ ...prev, [name]: value }));
	};

	const fieldProps = (name: keyof Form) => ({
		id: name,
		name,
		value: form[name],
		onChange: (
			e: React.ChangeEvent<
				HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
			>,
		) => handleForm(name, e.target.value),
	});

	const openNew = () => {
		if (!user) {
			navigate("/login");
			return;
		}
		setFormVisible(true);
	};

	const openEdit = (recipe: Recipe) => {
		setEditing(recipe);
		setForm(toForm(recipe));
		setFormVisible(true);
	};

	const search = filter.trim().toLowerCase();
	const filteredRecipes = recipes.filter((r) =>
		[r.title, r.description, CATEGORY_LABELS[r.category], ...r.tags].some(
			(value) => value.toLowerCase().includes(search),
		),
	);

	const { data: favoriteIds = [], error: favoritesError } = useQuery({
		queryKey: ["favorites", user?.id],
		queryFn: fetchFavorites,
		enabled: !!user, // don't fetch for visitors
	});

	console.log(favoritesError);

	const favoriteMutation = useMutation({
		mutationFn: async (recipeId: string) => {
			const { error } = favoriteIds.includes(recipeId)
				? await supabase.from("favorites").delete().eq("recipe_id", recipeId)
				: await supabase.from("favorites").insert({ recipe_id: recipeId });

			if (error) throw error;
		},
		// returning the promise keeps the button disabled until the list is fresh
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
	});

	const toggleFavorite = (recipeId: string) => {
		if (!user) {
			navigate("/login");
			return;
		}
		favoriteMutation.mutate(recipeId);
	};

	return (
		<>
			<div>
				<h1>Рецепти</h1>
				<button type="button" onClick={openNew}>
					Додати рецепт
				</button>
			</div>

			<input
				className="input"
				type="search"
				placeholder="Пошук рецептів..."
				value={filter}
				onChange={(e) => setFilter(e.target.value)}
			/>

			{isPending && <p>Завантаження...</p>}
			{loadError && <p style={{ color: "red" }}>{loadError.message}</p>}
			{deleteMutation.error && (
				<p style={{ color: "red" }}>{deleteMutation.error.message}</p>
			)}
			{!isPending && !loadError && filteredRecipes.length === 0 && (
				<p>Рецептів не знайдено</p>
			)}

			<div className="recipes__grid">
				{filteredRecipes.map((recipe) => {
					const isOwner = user?.id === recipe.author_id;

					return (
						<RecipeCard
							key={recipe.id}
							recipe={recipe}
							isFavorite={favoriteIds.includes(recipe.id)}
							isBusy={deleteMutation.isPending || favoriteMutation.isPending}
							onToggleFavorite={() => toggleFavorite(recipe.id)}
							onEdit={isOwner ? () => openEdit(recipe) : undefined}
							onDelete={
								isOwner
									? () => {
											if (window.confirm(`Видалити "${recipe.title}"?`)) {
												deleteMutation.mutate(recipe);
											}
										}
									: undefined
							}
							isFavoriteLoading={
								favoriteMutation.isPending &&
								favoriteMutation.variables === recipe.id
							}
						/>
					);
				})}
			</div>

			<Modal open={formVisible} onClose={closeForm}>
				<form
					className="modal__form"
					onSubmit={(e) => {
						e.preventDefault();
						saveMutation.mutate();
					}}
				>
					<button
						type="button"
						className="modal__form-close-btn"
						aria-label="Закрити"
						onClick={closeForm}
					>
						<XIcon />
					</button>
					<p style={{ fontSize: "1.5rem", fontWeight: "600" }}>
						{editing ? "Змінити рецепт" : "Новий рецепт"}
					</p>
					{saveMutation.error && (
						<strong style={{ color: "red" }}>
							{saveMutation.error.message}
						</strong>
					)}

					<div className="input-container">
						<label htmlFor="title">Назва</label>
						<input className="input" {...fieldProps("title")} required />
					</div>
					<div className="input-container">
						<label htmlFor="description">Опис</label>
						<textarea
							className="textarea"
							rows={6}
							{...fieldProps("description")}
						/>
					</div>
					<div className="input-container">
						<label htmlFor="category">Категорія</label>
						<select className="input" {...fieldProps("category")}>
							{Object.entries(CATEGORY_LABELS).map(([value, label]) => (
								<option key={value} value={value}>
									{label}
								</option>
							))}
						</select>
					</div>
					<div className="input-container">
						<label htmlFor="difficulty">Складність</label>
						<select className="input" {...fieldProps("difficulty")}>
							{Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
								<option key={value} value={value}>
									{label}
								</option>
							))}
						</select>
					</div>
					<div className="input-container">
						<label htmlFor="prep_time">Підготовка (хв)</label>
						<input
							className="input"
							type="number"
							min={0}
							{...fieldProps("prep_time")}
							required
						/>
					</div>
					<div className="input-container">
						<label htmlFor="cook_time">Приготування (хв)</label>
						<input
							className="input"
							type="number"
							min={0}
							{...fieldProps("cook_time")}
							required
						/>
					</div>
					<div className="input-container">
						<label htmlFor="servings">Порції</label>
						<input
							className="input"
							type="number"
							min={1}
							{...fieldProps("servings")}
							required
						/>
					</div>
					<div className="input-container">
						<label htmlFor="calories">Калорії на порцію</label>
						<input
							className="input"
							type="number"
							min={0}
							{...fieldProps("calories")}
						/>
					</div>
					<div className="input-container">
						<label htmlFor="ingredients">
							Інгредієнти (один на рядок: назва | кількість | одиниця)
						</label>
						<textarea
							className="textarea"
							rows={6}
							placeholder={"Борошно | 200 | г\nСіль"}
							{...fieldProps("ingredients")}
							required
						/>
					</div>
					<div className="input-container">
						<label htmlFor="steps">Кроки (один на рядок)</label>
						<textarea
							className="textarea"
							rows={6}
							{...fieldProps("steps")}
							required
						/>
					</div>
					<div className="input-container">
						<label htmlFor="tags">Теги (через кому)</label>
						<input className="input" {...fieldProps("tags")} />
					</div>
					<div className="input-container">
						<label>Зображення</label>
						<ImageDropzone
							onFileSelect={setFile}
							previewUrl={previewUrl ?? editing?.image_url ?? ""}
						/>
					</div>

					<button
						className="submit-btn"
						type="submit"
						disabled={saveMutation.isPending}
					>
						{saveMutation.isPending
							? "Збереження..."
							: editing
								? "Зберегти"
								: "Створити рецепт"}
					</button>
				</form>
			</Modal>
		</>
	);
}
