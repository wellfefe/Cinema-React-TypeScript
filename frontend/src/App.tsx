import { BrowserRouter } from "react-router-dom";
import { Nav } from "./components/Nav";
import { AppRouters } from "./routes";

function App() {
  return (
    <BrowserRouter>
      <Nav />
      <div className="container mt-4">
        <AppRouters />
      </div>
    </BrowserRouter>
  );
}

export default App;