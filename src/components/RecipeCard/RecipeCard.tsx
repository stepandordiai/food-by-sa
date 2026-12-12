import { Link } from "react-router-dom";
import type Recipe from "../../types/recipe";
import HeartFillIcon from "../icons/HeartFillIcon";
import HeartIcon from "../icons/HeartIcon";
import PencilIcon from "../icons/PencilIcon";
import TrashIcon from "../icons/TrashIcon";
import CameraIcon from "../icons/CameraIcon";
import { CATEGORY_LABELS, type RecipeDifficulty } from "../../types/recipe";
import SpinLoading from "../SpinLoading/SpinLoading";

type RecipeCardProps = {
	recipe: Recipe;
	isFavorite: boolean;
	isBusy?: boolean;
	onToggleFavorite: () => void;
	onEdit?: () => void; // pass only for the author
	onDelete?: () => void;
	isFavoriteLoading?: boolean;
};

const DIFFICULTY_LABELS: Record<RecipeDifficulty, string> = {
	easy: "Легко",
	medium: "Середньо",
	hard: "Складно",
};

export default function RecipeCard({
	recipe,
	isFavorite,
	isBusy,
	onToggleFavorite,
	onEdit,
	onDelete,
	isFavoriteLoading,
}: RecipeCardProps) {
	return (
		<div className="recipes__item">
			<Link
				className="recipes__item-link"
				to={`/recipes/${recipe.id}`}
				aria-label={recipe.title}
			>
				{recipe.image_url ? (
					<img
						className="recipes__card-img"
						src={recipe.image_url}
						alt={recipe.title}
					/>
				) : (
					<div className="recipes__item-img-ph">
						<CameraIcon size={72} />
					</div>
				)}
			</Link>
			<div className="recipes__details">
				<h2>{recipe.title}</h2>
				<p>{recipe.description}</p>
				<p>
					{CATEGORY_LABELS[recipe.category]} ·{" "}
					{recipe.prep_time + recipe.cook_time} хв ·{" "}
					{DIFFICULTY_LABELS[recipe.difficulty]}
				</p>
			</div>

			<div className="recipes__actions">
				{onEdit && (
					<button
						className="recipes__action-btn"
						type="button"
						aria-label="Змінити"
						onClick={onEdit}
					>
						<PencilIcon />
					</button>
				)}
				{onDelete && (
					<button
						className="recipes__action-btn"
						type="button"
						aria-label="Видалити"
						disabled={isBusy}
						onClick={onDelete}
					>
						<TrashIcon />
					</button>
				)}
				<button
					className={`recipes__action-btn ${
						isFavorite ? "recipes__action-btn--favorite" : ""
					}`}
					type="button"
					style={{ marginLeft: "auto" }}
					aria-label="В обране"
					aria-pressed={isFavorite}
					disabled={isFavoriteLoading}
					onClick={onToggleFavorite}
				>
					{isFavoriteLoading ? (
						<SpinLoading />
					) : isFavorite ? (
						<HeartFillIcon />
					) : (
						<HeartIcon />
					)}
				</button>
			</div>
		</div>
	);
}
