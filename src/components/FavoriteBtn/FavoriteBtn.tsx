import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../../lib/supabase";
import SpinLoading from "../SpinLoading/SpinLoading";
import HeartFillIcon from "../icons/HeartFillIcon";
import HeartIcon from "../icons/HeartIcon";
import "./styles.scss";

const fetchFavorites = async (): Promise<string[]> => {
	const { data, error } = await supabase.from("favorites").select("recipe_id");

	if (error) throw error;
	return data.map((row) => row.recipe_id);
};

export default function FavoriteBtn({ recipeId }: { recipeId: string }) {
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const [user, setUser] = useState<User | null>(null);

	useEffect(() => {
		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((_event, session) => {
			setUser(session?.user ?? null);
		});

		return () => subscription.unsubscribe();
	}, []);

	const { data: favoriteIds = [] } = useQuery({
		queryKey: ["favorites", user?.id],
		queryFn: fetchFavorites,
		enabled: !!user,
	});

	const isFavorite = favoriteIds.includes(recipeId);

	const mutation = useMutation({
		mutationFn: async () => {
			const { error } = isFavorite
				? await supabase.from("favorites").delete().eq("recipe_id", recipeId)
				: await supabase.from("favorites").insert({ recipe_id: recipeId });

			if (error) throw error;
		},
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
		onError: (error) => alert(error.message),
	});

	return (
		<button
			className={`recipes__action-btn ${
				isFavorite ? "recipes__action-btn--favorite" : ""
			}`}
			type="button"
			style={{ marginLeft: "auto" }}
			aria-label="В обране"
			aria-pressed={isFavorite}
			disabled={mutation.isPending}
			onClick={() => (user ? mutation.mutate() : navigate("/login"))}
		>
			{mutation.isPending ? (
				<SpinLoading />
			) : isFavorite ? (
				<HeartFillIcon />
			) : (
				<HeartIcon />
			)}
		</button>
	);
}
