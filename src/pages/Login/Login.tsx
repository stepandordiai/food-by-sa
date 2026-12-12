import { supabase } from "../../lib/supabase";
import { useState } from "react";
import "./styles.scss";

const Login = () => {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [authError, setAuthError] = useState("");
	const [authLoading, setAuthLoading] = useState(false);
	const [success, setSuccess] = useState("");
	const [forgotPassword, setForgotPassword] = useState(false);
	const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
	const [name, setName] = useState("");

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
				setSuccess("Password reset email sent - please check your inbox.");
				setForgotPassword(false);
				return;
			}

			if (authMode === "signup" && name.trim().split(/\s+/).length !== 2) {
				setAuthError("Enter correct full name (example: John Doe)");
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
					data: { full_name: name.trim() },
					emailRedirectTo: `${window.location.origin}/login`,
				},
			});

			if (error) throw error;

			// Go back to login form
			setAuthMode("signin");

			// Clear signup fields
			setName("");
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
				<img src="/logo.svg" width={100} alt="" />
				<h1 style={{ fontSize: "2rem" }}>Workshift</h1>
			</div>
			{authError && <strong style={{ color: "red" }}>{authError}</strong>}
			<form className="login-form" onSubmit={handleAuth}>
				<p className="login__form-heading">
					{forgotPassword
						? "Reset password"
						: authMode === "signup"
							? "Sign up"
							: "Sign in"}
				</p>
				{success && <p style={{ color: "#0f0" }}>{success}</p>}
				{authMode === "signup" && !forgotPassword && (
					<div className="login-input-container">
						<label className="auth-label" htmlFor="auth-name">
							Full name
						</label>
						<input
							id="auth-name"
							type="text"
							value={name}
							onChange={(e) => setName(e.target.value)}
							required
						/>
					</div>
				)}
				<div className="login-input-container">
					<label htmlFor="auth-email">Email</label>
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
						<label htmlFor="auth-password">Password</label>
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
							? "Recovering..."
							: "Recover password"
						: authLoading
							? "Wait..."
							: authMode === "signin"
								? "Login"
								: "Register"}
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
							{forgotPassword ? "Login" : "Forgot password?"}
						</button>
					)}
					{!forgotPassword && (
						<div style={{ alignSelf: "flex-end" }}>
							{authMode === "signin" ? (
								<span>
									No account?{" "}
									<button
										type="button"
										className="underline-effect"
										onClick={() => {
											setAuthMode("signup");
											setAuthError("");
											setSuccess("");
										}}
									>
										Sign up
									</button>
								</span>
							) : (
								<span>
									Have an account?{" "}
									<button
										type="button"
										className="underline-effect"
										onClick={() => {
											setAuthMode("signin");
											setAuthError("");
											setSuccess("");
										}}
									>
										Sign in
									</button>
								</span>
							)}
						</div>
					)}
				</div>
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

export default Login;
