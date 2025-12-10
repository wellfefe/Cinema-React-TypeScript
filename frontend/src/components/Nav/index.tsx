import { Link } from "react-router-dom";

export const Nav = () => {
  return (
    <div className="bg-dark mb-4">
      <div className="container py-3 text-center">
        {/* LOGO / MARCA */}
        <Link
          to="/"
          className="d-inline-flex align-items-center text-decoration-none mb-3"
        >
          <i className="bi bi-film fs-2 me-2 text-success"></i>
          <span className="fw-bold fs-3 text-success">CineWeb</span>
        </Link>

        {/* MENU CENTRALIZADO */}
        <ul className="nav justify-content-center">
          <li className="nav-item mx-2">
            <Link to="/filmes" className="nav-link text-success fw-semibold">
              Filmes
            </Link>
          </li>
          <li className="nav-item mx-2">
            <Link to="/salas" className="nav-link text-success fw-semibold">
              Salas
            </Link>
          </li>
          <li className="nav-item mx-2">
            <Link to="/sessoes" className="nav-link text-success fw-semibold">
              Sessões
            </Link>
          </li>
          <li className="nav-item mx-2">
            <Link to="/lanches" className="nav-link text-success fw-semibold">
              Lanches
            </Link>
          </li>
          <li className="nav-item mx-2">
            <Link to="/ingressos" className="nav-link text-success fw-semibold">
              Ingressos
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
};