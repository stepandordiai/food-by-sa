import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import "./Header.scss";
import { supabase } from "../../../lib/supabase";
import type { User } from "@supabase/supabase-js";
import { extractNameInitials } from "../../../utils/helpers";
import HeartIcon from "../../icons/HeartIcon";
import BookIcon from "../../icons/BookIcon";
import PlusIcon from "../../icons/PlusIcon";
import HouseIcon from "../../icons/HouseIcon";

const Header = () => {
	const [currentUser, setCurrentUser] = useState<User | null>(null);

	useEffect(() => {
		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((_event, session) => {
			setCurrentUser(session?.user ?? null);
		});

		return () => subscription.unsubscribe();
	}, []);

	const fullName: string = currentUser?.user_metadata.full_name ?? "";

	return (
		<header className="header">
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
				<NavLink
					className={({ isActive }) =>
						`header__nav-link ${isActive ? "header__nav-link--selected" : ""}`
					}
					to="/f"
				>
					<PlusIcon size={20} />
				</NavLink>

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
	);
};

export default Header;
