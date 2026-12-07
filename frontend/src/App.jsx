import { BrowserRouter } from "react-router-dom";
import { AvenourProvider } from "./context/AvenourContext";
import { AppRoutes } from "./routes/AppRoutes";

export default function App() {
  return (
    <BrowserRouter>
      <AvenourProvider>
        <AppRoutes />
      </AvenourProvider>
    </BrowserRouter>
  );
}
