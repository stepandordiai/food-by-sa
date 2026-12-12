import type { CSSProperties } from "react";
import "./styles.scss";

type SpinLoadingProps = {
	bgColor?: string;
};

const SpinLoading = ({ bgColor = "#000" }: SpinLoadingProps) => {
	return (
		<span
			style={
				{
					"--spin-bg-clr": bgColor,
				} as CSSProperties
			}
			className="spin-loading"
		></span>
	);
};

export default SpinLoading;
