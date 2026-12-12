import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import type RecipeType from "../../types/recipe";
import { CATEGORY_LABELS, DIFFICULTY_LABELS } from "../../types/recipe";
import FavoriteBtn from "../../components/FavoriteBtn/FavoriteBtn";
import ArrowLeftIcon from "../../components/icons/ArrowLeftIcon";
import "./styles.scss";
import { useState } from "react";
import ChevronDownIcon from "../../components/icons/ChevronDownIcon";
import CameraIcon from "../../components/icons/CameraIcon";

const fetchRecipe = async (id: string): Promise<RecipeType | null> => {
	const { data, error } = await supabase
		.from("recipes")
		.select("*")
		.eq("id", id)
		.maybeSingle(); // null if not found

	if (error) throw error;
	return data as RecipeType | null;
};

export default function Recipe() {
	const { id } = useParams<{ id: string }>();

	const [ingredientsExpanded, setIngredientsExpanded] = useState(false);
	const [stepsExpanded, setStepsExpanded] = useState(false);

	const {
		data: recipe,
		isPending,
		error,
	} = useQuery({
		queryKey: ["recipes", id],
		queryFn: () => fetchRecipe(id!),
		enabled: !!id,
	});

	if (isPending) return <p>Завантаження...</p>;
	if (error) return <p style={{ color: "red" }}>{error.message}</p>;
	if (!recipe) return <p>Рецепт не знайдено</p>;

	return (
		<article className="recipe">
			<div className="recipe__header">
				<Link className="recipe__back-btn" to="/recipes">
					<ArrowLeftIcon />
				</Link>
				<FavoriteBtn recipeId={recipe.id} />
			</div>
			<header className="recipe__d">
				<h1 className="recipe__heading">{recipe.title}</h1>
				{/* <p className="recipe__author">Автор: {recipe.author_name}</p> */}
			</header>
			{recipe.image_url ? (
				<img
					className="recipe__img"
					src={recipe.image_url}
					alt={recipe.title}
				/>
			) : (
				<div className="recipe__img-ph">
					<CameraIcon size={72} />
				</div>
			)}
			<p className="recipe__description">{recipe.description}</p>

			<dl className="recipe__info">
				<div className="recipe__info-item">
					<dt>Категорія</dt>
					<dd>{CATEGORY_LABELS[recipe.category]}</dd>
				</div>
				<div className="recipe__info-item">
					<dt>Складність</dt>
					<dd>{DIFFICULTY_LABELS[recipe.difficulty]}</dd>
				</div>
				<div className="recipe__info-item">
					<dt>Підготовка</dt>
					<dd>{recipe.prep_time} хв</dd>
				</div>
				<div className="recipe__info-item">
					<dt>Приготування</dt>
					<dd>{recipe.cook_time} хв</dd>
				</div>
				<div className="recipe__info-item">
					<dt>Порції</dt>
					<dd>{recipe.servings}</dd>
				</div>
				{recipe.calories !== null && (
					<div className="recipe__info-item">
						<dt>Калорії на порцію</dt>
						<dd>{recipe.calories} ккал</dd>
					</div>
				)}
			</dl>

			<section className="recipe__ingredients">
				<div
					style={{
						display: "flex",
						justifyContent: "space-between",
						alignItems: "center",
					}}
				>
					<h2>Інгредієнти</h2>
					<button
						className={`recipe__expand-btn ${
							ingredientsExpanded ? "recipe__expand-btn--expanded" : ""
						}`}
						type="button"
						onClick={() => setIngredientsExpanded((prev) => !prev)}
					>
						<ChevronDownIcon />
					</button>
				</div>
				<div
					className={`recipe__expand-container ${ingredientsExpanded ? "recipe__expand-container--expanded" : ""}`}
				>
					<ul style={{ overflow: "hidden" }}>
						{recipe.ingredients.map((ingredient, index) => (
							<li key={index} className="recipe__ingredient">
								<span>{ingredient.name}</span>
								<span>
									{ingredient.amount} {ingredient.unit}
								</span>
							</li>
						))}
					</ul>
				</div>
			</section>
			<section className="recipe__steps">
				<div
					style={{
						display: "flex",
						justifyContent: "space-between",
						alignItems: "center",
					}}
				>
					<h2>Приготування</h2>
					<button
						className={`recipe__expand-btn ${
							stepsExpanded ? "recipe__expand-btn--expanded" : ""
						}`}
						type="button"
						onClick={() => setStepsExpanded((prev) => !prev)}
					>
						<ChevronDownIcon />
					</button>
				</div>
				<div
					className={`recipe__expand-container ${stepsExpanded ? "recipe__expand-container--expanded" : ""}`}
				>
					<ol style={{ overflow: "hidden" }}>
						{recipe.steps.map((step, index) => (
							<li key={index} className="recipe__step">
								<p>{step.text}</p>
								{step.image_url && <img src={step.image_url} alt="" />}
							</li>
						))}
					</ol>
				</div>
			</section>
			{recipe.tags.length > 0 && (
				<ul className="recipe__tags">
					{recipe.tags.map((tag, index) => (
						<li key={index} className="recipe__tag">
							#{tag}
						</li>
					))}
				</ul>
			)}
		</article>
	);
}
