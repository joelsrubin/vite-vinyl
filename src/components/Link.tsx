import { Link } from "react-router-dom";
import { isMobile } from "react-device-detect";
import { ClipLoader } from "react-spinners";

export function MyLink({
  text = "",
  to = "",
  isLoading = false,
  className,
}: {
  text: string;
  to: string;
  isLoading?: boolean;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={
        className ??
        `${
          isMobile ? "w-1/2" : "w-1/4"
        } bg-green-200 p-5 rounded hover:bg-green-300 font-mono whitespace-no-wrap text-center text-xl`
      }
    >
      {isLoading ? <ClipLoader size={20} /> : text}
    </Link>
  );
}
