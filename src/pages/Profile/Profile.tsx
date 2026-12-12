import { supabase } from "../../lib/supabase";
import "./styles.scss";

export default function Profile() {
	const handleLogout = async () => {
		await supabase.auth.signOut();
	};

	return (
		<div>
			<h1>Profile</h1>
			<button onClick={handleLogout} type="button">
				Вийти
			</button>
		</div>
	);
}
