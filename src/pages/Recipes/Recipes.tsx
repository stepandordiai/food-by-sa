import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import RecipeCard from "../../components/RecipeCard/RecipeCard";
import RecipeFormModal from "../../components/RecipeFormModal/RecipeFormModal";
import { supabase } from "../../lib/supabase";
import type Recipe from "../../types/recipe";
import { CATEGORY_LABELS } from "../../types/recipe";
import "./styles.scss";

const BUCKET = "recipes";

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

const removeImage = async (url: string | null) => {
	const path = url?.split(`/${BUCKET}/`)[1];
	if (path) await supabase.storage.from(BUCKET).remove([path]);
};

export default function Recipes() {
	const queryClient = useQueryClient();
	const navigate = useNavigate();

	const [user, setUser] = useState<User | null>(null);
	const [editing, setEditing] = useState<Recipe | null>(null);
	const [filter, setFilter] = useState("");

	useEffect(() => {
		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((_event, session) => {
			setUser(session?.user ?? null);
		});

		return () => subscription.unsubscribe();
	}, []);

	const {
		data: recipes = [],
		isPending,
		error: loadError,
	} = useQuery({ queryKey: ["recipes"], queryFn: fetchRecipes });

	const { data: favoriteIds = [], error: favoritesError } = useQuery({
		queryKey: ["favorites", user?.id],
		queryFn: fetchFavorites,
		enabled: !!user, // don't fetch for visitors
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

	const handleDelete = (recipe: Recipe) => {
		if (window.confirm(`Видалити "${recipe.title}"?`)) {
			deleteMutation.mutate(recipe);
		}
	};

	const search = filter.trim().toLowerCase();
	const filteredRecipes = recipes.filter((r) =>
		[r.title, r.description, CATEGORY_LABELS[r.category], ...r.tags].some(
			(value) => value.toLowerCase().includes(search),
		),
	);

	const error =
		loadError ??
		favoritesError ??
		deleteMutation.error ??
		favoriteMutation.error;

	return (
		<>
			<h1>Рецепти</h1>
			<input
				className="input"
				type="search"
				placeholder="Пошук рецептів..."
				value={filter}
				onChange={(e) => setFilter(e.target.value)}
			/>

			{isPending && <p>Завантаження...</p>}
			{error && <p style={{ color: "red" }}>{error.message}</p>}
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
							isBusy={deleteMutation.isPending}
							isFavoriteLoading={
								favoriteMutation.isPending &&
								favoriteMutation.variables === recipe.id
							}
							onToggleFavorite={() => toggleFavorite(recipe.id)}
							onEdit={isOwner ? () => setEditing(recipe) : undefined}
							onDelete={isOwner ? () => handleDelete(recipe) : undefined}
						/>
					);
				})}
			</div>

			{editing && (
				<RecipeFormModal editing={editing} onClose={() => setEditing(null)} />
			)}
		</>
	);
}
