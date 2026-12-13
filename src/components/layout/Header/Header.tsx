import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "./Header.scss";
import { supabase } from "../../../lib/supabase";
import type { User } from "@supabase/supabase-js";
import { extractNameInitials } from "../../../utils/helpers";
import HeartIcon from "../../icons/HeartIcon";
import BookIcon from "../../icons/BookIcon";
import PlusIcon from "../../icons/PlusIcon";
import HouseIcon from "../../icons/HouseIcon";
import classNames from "classnames";
import RecipeFormModal from "../../RecipeFormModal/RecipeFormModal";

const Header = () => {
	const [currentUser, setCurrentUser] = useState<User | null>(null);
	const [headerHidden, setHeaderHidden] = useState(false);

	useEffect(() => {
		const lastPositions = new WeakMap<Element, number>();

		function handleScroll(e: Event) {
			const el =
				e.target === document
					? document.documentElement
					: (e.target as Element);
			const max = el.scrollHeight - el.clientHeight;
			if (max <= 0) return; // not vertically scrollable

			const scrollY = Math.min(Math.max(el.scrollTop, 0), max);
			const prevScrollY = lastPositions.get(el) ?? 0;
			if (Math.abs(scrollY - prevScrollY) < 5 && scrollY !== 0) return;

			setHeaderHidden(scrollY > prevScrollY);
			lastPositions.set(el, scrollY);
		}

		const options = { capture: true, passive: true };
		document.addEventListener("scroll", handleScroll, options);

		return () => document.removeEventListener("scroll", handleScroll, options);
	}, []);

	useEffect(() => {
		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((_event, session) => {
			setCurrentUser(session?.user ?? null);
		});

		return () => subscription.unsubscribe();
	}, []);

	const fullName: string = currentUser?.user_metadata.full_name ?? "";

	const navigate = useNavigate();
	const [isFormOpen, setIsFormOpen] = useState(false);

	const openNew = async () => {
		const {
			data: { session },
		} = await supabase.auth.getSession();

		if (session) setIsFormOpen(true);
		else navigate("/login");
	};

	return (
		<>
			<header
				className={classNames("header", {
					"header--hidden": headerHidden,
				})}
			>
				{/* <NavLink className="header__logo" to="/">
				<img src="/logo.svg" width={24} alt="" />
				<span>Food by SA</span>
			</NavLink> */}
				<nav className="header__nav">
					<NavLink
						className={({ isActive }) =>
							`header__nav-link ${isActive ? "header__nav-link--selected" : ""}`
						}
						to="/"
					>
						<HouseIcon size={20} />
					</NavLink>
					<NavLink
						className={({ isActive }) =>
							`header__nav-link ${isActive ? "header__nav-link--selected" : ""}`
						}
						to="/recipes"
					>
						<BookIcon size={20} />
					</NavLink>
					<button
						className="header__nav-link"
						type="button"
						aria-label="Додати рецепт"
						onClick={openNew}
					>
						<PlusIcon size={20} />
					</button>

					<NavLink
						className={({ isActive }) =>
							`header__nav-link ${isActive ? "header__nav-link--selected" : ""}`
						}
						to="/favorites"
					>
						<HeartIcon size={20} />
					</NavLink>
					<NavLink
						className={({ isActive }) =>
							`header__profile-link ${isActive ? "header__profile-link--selected" : ""}`
						}
						to={`/users/${currentUser?.id}`}
					>
						<span className="sidebar__avatar">
							{fullName ? extractNameInitials(fullName) : ""}
						</span>
					</NavLink>
				</nav>
			</header>
			{isFormOpen && <RecipeFormModal onClose={() => setIsFormOpen(false)} />}
		</>
	);
};

export default Header;
