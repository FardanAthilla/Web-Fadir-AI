import { Routes, Route } from "react-router-dom";

import Home from "../Page/home";
import NotFound from "../error/error";


function AppRouter() {
  return (
    <Routes>

      <Route
        path="/"
        element={
            <Home />
        }
      />
      {/* Not Found */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default AppRouter;
