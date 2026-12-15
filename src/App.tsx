import { BrowserRouter, Route, Routes } from "react-router-dom";

import { HomePage } from "./pages/Homepage";
import Library from "./pages/Library";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/:userName" element={<Library />} />
      </Routes>
    </BrowserRouter>
  );
}
