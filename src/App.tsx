import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Home from "./pages/Home/Home";
import {
	BrowserRouter as Router,
	Routes,
	Route,
	Navigate,
} from "react-router-dom";
import { supabase } from "./lib/supabase";
import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import Header from "./components/layout/Header/Header";
import Login from "./pages/Login/Login";
import ResetPassword from "./pages/ResetPassword/ResetPassword";
import Recipes from "./pages/Recipes/Recipes";
import Recipe from "./pages/Recipe/Recipe";
import "./styles/App.scss";
import Favorites from "./pages/Favorites/Favorites";
import Profile from "./pages/Profile/Profile";

const queryClient = new QueryClient();

function App() {
	const [session, setSession] = useState<Session | null>(null);
	const [authLoading, setAuthLoading] = useState(true);

	// TODO: LEARN THIS
	useEffect(() => {
		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((_event, session) => {
			setSession(session);
			setAuthLoading(false);
		});

		return () => subscription.unsubscribe();
	}, []);

	if (authLoading) return null;

	return (
		<QueryClientProvider client={queryClient}>
			<Router>
				<Routes>
					<Route path="/reset-password" element={<ResetPassword />} />
					<Route
						path="/login"
						element={!session ? <Login /> : <Navigate to="/" replace />}
					/>
					<Route
						path="/*"
						element={
							<div className="layout">
								<div style={{ width: "100%" }}>
									<Header />
									<main className="main">
										<Routes>
											<Route path="/" element={<Home />} />
											<Route path="/recipes" element={<Recipes />} />
											<Route path="/recipes/:id" element={<Recipe />} />
											<Route
												path="/favorites"
												element={
													session ? (
														<Favorites />
													) : (
														<Navigate to="/login" replace />
													)
												}
											/>
											<Route
												path="/users/:id"
												element={
													session ? (
														<Profile />
													) : (
														<Navigate to="/login" replace />
													)
												}
											/>
											<Route path="*" element={<Navigate to="/" replace />} />
										</Routes>
									</main>
								</div>
							</div>
						}
					/>
				</Routes>
			</Router>
		</QueryClientProvider>
	);
}

export default App;
