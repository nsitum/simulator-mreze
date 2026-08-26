import { Link, useLocation, useNavigate } from 'react-router-dom';

function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();

  const navigateToSection = (id: string) => {
    if (location.pathname === '/') {
      navigate(`/#${id}`);
      return;
    }

    navigate(`/#${id}`);
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <h2 className="logo">NetSim</h2>

        <div className="nav-links">
          <span onClick={() => navigateToSection('ip-section')}>
            IP Kalkulator
          </span>

          <span onClick={() => navigateToSection('topology-section')}>
            Vizualizacija
          </span>

          <span>
            <Link to="/about">O projektu</Link>
          </span>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
