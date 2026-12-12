import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { useNavigate } from "react-router-dom";
import EyeFillIcon from "../../components/icons/EyeFillIcon";
import EyeSlashIcon from "../../components/icons/EyeSlashIcon";
import "./styles.scss";

const ResetPassword = () => {
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);

	const navigate = useNavigate();

	const handleResetPassword = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();

		setLoading(true);
		setError("");

		try {
			const { error } = await supabase.auth.updateUser({
				password,
			});

			if (error) throw error;
			await supabase.auth.signOut();
			navigate("/login", { replace: true });
		} catch (error) {
			setError(error instanceof Error ? error.message : "Password reset error");
		} finally {
			setLoading(false);
		}
	};

	return (
		<main className="reset-password">
			<div className="login__logo">
				<img src="/logo.svg" width={100} alt="P&A Vision Workshift logo" />
				<h1 style={{ fontSize: "2rem" }}>Workshift</h1>
			</div>
			<form className="reset-password__form" onSubmit={handleResetPassword}>
				<h2 className="reset-password__form-heading">Reset password</h2>
				{error && <p>{error}</p>}
				<div className="reset-password-input-container">
					<label
						className="reset-password__label"
						htmlFor="reset-password-password"
					>
						New password
					</label>
					<div className="reset-password__form-input-container">
						<input
							id="reset-password-password"
							className="reset-password__input"
							type={showPassword ? "text" : "password"}
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							required
							minLength={6}
						/>
						<button
							onClick={() => setShowPassword((prev) => !prev)}
							className="reset-password__form-btn"
							type="button"
						>
							{showPassword ? <EyeFillIcon /> : <EyeSlashIcon />}
						</button>
					</div>
				</div>
				<button
					className="reset-password__btn"
					type="submit"
					disabled={loading}
				>
					{loading ? "Updating password..." : "Update password"}
				</button>
			</form>
			<p className="login__author">
				Created by{" "}
				<a
					className="underline-effect"
					href="https://www.heeeyooo.com"
					target="_blank"
					rel="noopener noreferrer"
				>
					<span>heeeyooo studio</span>
				</a>
			</p>
		</main>
	);
};

export default ResetPassword;
