import { supabase } from "../../lib/supabase";
import { useState } from "react";
import "./styles.scss";

const Login = () => {
	const [fullName, setFullName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [authError, setAuthError] = useState("");
	const [authLoading, setAuthLoading] = useState(false);
	const [success, setSuccess] = useState("");
	const [forgotPassword, setForgotPassword] = useState(false);
	const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");

	// TODO: LEARN THIS
	const handleAuth = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setAuthError("");
		setAuthLoading(true);
		setSuccess("");

		try {
			if (forgotPassword) {
				const { error } = await supabase.auth.resetPasswordForEmail(email, {
					redirectTo: `${window.location.origin}/reset-password`,
				});

				if (error) throw error;
				setSuccess(
					"Лист для скидання пароля надіслано — перевірте свою поштову скриньку.",
				);
				setForgotPassword(false);
				return;
			}

			if (authMode === "signup" && fullName.trim().split(/\s+/).length !== 2) {
				setAuthError("Введіть коректне повне ім’я (наприклад: Іван Петренко)");
				return;
			}

			if (authMode === "signin") {
				const { error } = await supabase.auth.signInWithPassword({
					email,
					password,
				});

				if (error) throw error;

				return;
			}

			const { error } = await supabase.auth.signUp({
				email,
				password,
				options: {
					data: { full_name: fullName.trim() },
					emailRedirectTo: `${window.location.origin}/login`,
				},
			});

			if (error) throw error;

			// Go back to login form
			setAuthMode("signin");

			// Clear signup fields
			setFullName("");
			setEmail("");
			setPassword("");

			setSuccess(
				"Акаунт створено. Підтвердьте свою електронну пошту, а потім увійдіть.",
			);
		} catch (error) {
			setAuthError(
				error instanceof Error ? error.message : "Authentication error",
			);
		} finally {
			setAuthLoading(false);
		}
	};

	return (
		<main className="login-main">
			<div className="login__logo">
				<h1 style={{ fontSize: "2rem" }}>Food by SA</h1>
			</div>
			{authError && <strong style={{ color: "red" }}>{authError}</strong>}
			<form className="login-form" onSubmit={handleAuth}>
				<p className="login__form-heading">
					{forgotPassword
						? "Відновлення пароля"
						: authMode === "signup"
							? "Реєстрація"
							: "Вхід"}
				</p>
				{success && <p style={{ color: "#0f0" }}>{success}</p>}
				{authMode === "signup" && !forgotPassword && (
					<div className="login-input-container">
						<label className="auth-label" htmlFor="auth-name">
							Ім'я та Прізвище
						</label>
						<input
							id="auth-name"
							type="text"
							value={fullName}
							onChange={(e) => setFullName(e.target.value)}
							required
						/>
					</div>
				)}
				<div className="login-input-container">
					<label htmlFor="auth-email">Електронна пошта</label>
					<input
						id="auth-email"
						onChange={(e) => setEmail(e.target.value)}
						value={email}
						type="email"
						required
					/>
				</div>
				{!forgotPassword && (
					<div className="login-input-container">
						<label htmlFor="auth-password">Пароль</label>
						<input
							id="auth-password"
							onChange={(e) => setPassword(e.target.value)}
							value={password}
							type="password"
							required
						/>
					</div>
				)}

				<button
					className="login-submit-btn"
					type="submit"
					disabled={authLoading}
				>
					{/* TODO: learn this */}
					{forgotPassword
						? authLoading
							? "Відновлкння..."
							: "Відновити пароль"
						: authLoading
							? "Зачекайте..."
							: authMode === "signin"
								? "Увійти"
								: "Зареєструватись"}
				</button>
				<div>
					{authMode === "signin" && (
						<button
							type="button"
							className="underline-effect"
							onClick={() => {
								setForgotPassword((prev) => !prev);
								setAuthError("");
								setSuccess("");
							}}
						>
							{forgotPassword ? "Вхід" : "Забули пароль?"}
						</button>
					)}
					{!forgotPassword && (
						<div style={{ alignSelf: "flex-end" }}>
							{authMode === "signin" ? (
								<span>
									Немаєте акаунта?{" "}
									<button
										type="button"
										className="underline-effect"
										onClick={() => {
											setAuthMode("signup");
											setAuthError("");
											setSuccess("");
										}}
									>
										Реєстрація
									</button>
								</span>
							) : (
								<span>
									Вже створений акаунт?{" "}
									<button
										type="button"
										className="underline-effect"
										onClick={() => {
											setAuthMode("signin");
											setAuthError("");
											setSuccess("");
										}}
									>
										Вхід
									</button>
								</span>
							)}
						</div>
					)}
				</div>
			</form>
			<p>
				Created by{" "}
				<a
					className="underline-effect"
					href="https://www.heeeyooo.com"
					target="_blank"
					rel="noopener noreferrer"
				>
					heeeyooo studio
				</a>
			</p>
		</main>
	);
};

export default Login;
