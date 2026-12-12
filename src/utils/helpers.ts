export const capitalizeDay = (day: string) =>
	day?.charAt(0).toUpperCase() + day.slice(1);

// TODO: learn this
export const dateToDayName = (dateStr: string) => {
	const date = new Date(dateStr);
	return date.toLocaleDateString("cs-CZ", { weekday: "long" });
};

// TODO: learn this
export const extractNameInitials = (userName: string): string => {
	if (!userName) return "";

	const name = userName.trim().split(" ").filter(Boolean);

	const firstName = name[0].charAt(0) || "";
	const lastName = name[1].charAt(0) || "";

	return firstName + lastName;
};

// TODO:
export const isValidTime = (time?: string) => {
	return /^([01]\d|2[0-3]):[0-5]\d$/.test(time || "");
};

export const formatTime = (time?: string | null) => {
	if (!time) return "";

	const [hours, minutes] = time.split(":");

	return `${hours}:${minutes}`;
};

export const formatEuropeDate = (dateStr: string) => {
	const [year, month, day] = dateStr.split("-");

	return `${day}.${month}.${year}`;
};

export const parseLocalDate = (dateStr: string) => {
	const [year, month, day = 1] = dateStr.split("-").map(Number);

	return new Date(year, month - 1, day);
};

export const toLocalDateString = (date: Date) => {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
};

// TODO: learn this
export const getWeekdayName = (dateStr: string) => {
	const date = parseLocalDate(dateStr);
	return date.toLocaleDateString("en-US", { weekday: "long" });
};

// TODO: learn this
export const getMonthName = (dateStr: string, lng: string) => {
	const date = parseLocalDate(dateStr);
	return date.toLocaleDateString(lng === "cs" ? "cs-CZ" : "en-US", {
		month: "long",
	});
};
