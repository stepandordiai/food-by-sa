import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Modal from "../Modal/Modal";
import ImageDropzone from "../ImgDropzone/ImgDropzone";
import { supabase } from "../../lib/supabase";
import type Recipe from "../../types/recipe";
import type {
	Ingredient,
	NewRecipe,
	RecipeCategory,
	RecipeDifficulty,
} from "../../types/recipe";
import { CATEGORY_LABELS } from "../../types/recipe";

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

type RecipeFormModalProps = {
	editing?: Recipe; // omit to create a new recipe
	onClose: () => void;
};

// Render it only while open: every mount starts with a fresh form
export default function RecipeFormModal({
	editing,
	onClose,
}: RecipeFormModalProps) {
	const queryClient = useQueryClient();

	const [form, setForm] = useState<Form>(() =>
		editing ? toForm(editing) : EMPTY_FORM,
	);
	const [file, setFile] = useState<File | null>(null);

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

	const saveMutation = useMutation({
		mutationFn: async () => {
			const {
				data: { session },
			} = await supabase.auth.getSession();
			const user = session?.user;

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
			onClose();
		},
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

	return (
		<Modal open onClose={onClose}>
			<form
				className="modal__form"
				onSubmit={(e) => {
					e.preventDefault();
					saveMutation.mutate();
				}}
			>
				<button
					type="button"
					className="close-btn modal-close-btn"
					aria-label="Закрити"
					onClick={onClose}
				>
					✕
				</button>
				<p style={{ fontSize: "1.5rem", fontWeight: "600" }}>
					{editing ? "Змінити рецепт" : "Новий рецепт"}
				</p>
				{saveMutation.error && (
					<strong style={{ color: "red" }}>{saveMutation.error.message}</strong>
				)}

				<div className="input-container">
					<label htmlFor="title">Назва</label>
					<input className="input" {...fieldProps("title")} required />
				</div>
				<div className="input-container">
					<label htmlFor="description">Опис</label>
					<textarea
						className="textarea"
						rows={3}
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
	);
}
