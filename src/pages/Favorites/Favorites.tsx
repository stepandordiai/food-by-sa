import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import type Recipe from "../../types/recipe";
import RecipeCard from "../../components/RecipeCard/RecipeCard";
import "./styles.scss";

const fetchFavoriteRecipes = async (): Promise<Recipe[]> => {
	// !inner keeps only recipes that have a favorites row (RLS: only yours)
	const { data, error } = await supabase
		.from("recipes")
		.select("*, favorites!inner(user_id)")
		.order("created_at", { ascending: false });

	if (error) throw error;
	return data as Recipe[];
};

export default function Favorites() {
	const queryClient = useQueryClient();

	const {
		data: recipes = [],
		isPending,
		error,
	} = useQuery({
		queryKey: ["favorites", "recipes"],
		queryFn: fetchFavoriteRecipes,
	});

	const removeMutation = useMutation({
		mutationFn: async (recipeId: string) => {
			const { error } = await supabase
				.from("favorites")
				.delete()
				.eq("recipe_id", recipeId);

			if (error) throw error;
		},
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
	});

	return (
		<>
			<h1>Обране</h1>

			{isPending && <p>Завантаження...</p>}
			{(error || removeMutation.error) && (
				<p style={{ color: "red" }}>
					{(error ?? removeMutation.error)?.message}
				</p>
			)}
			{!isPending && !error && recipes.length === 0 && (
				<p>У вас ще немає обраних рецептів</p>
			)}

			<div className="recipes__grid">
				{recipes.map((recipe) => (
					<RecipeCard
						key={recipe.id}
						recipe={recipe}
						isFavorite
						onToggleFavorite={() => removeMutation.mutate(recipe.id)}
						isFavoriteLoading={
							removeMutation.isPending && removeMutation.variables === recipe.id
						}
					/>
				))}
			</div>
		</>
	);
}
