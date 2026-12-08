import { Link } from "react-router-dom";
import { useDocumentTitle } from "../utils/useDocumentTitle";

export default function NotFound() {
  useDocumentTitle("Page not found");
  return (
    <div>
      <h1>404 - Page not found</h1>
      <Link to="/">Back to Home</Link>
    </div>
  );
}