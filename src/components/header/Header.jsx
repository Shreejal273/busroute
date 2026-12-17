import Headercss from "./Header.module.css";
import Logo from "../logo/Logo";
import PublicNavbar from "../navbar/PublicNavbar";
import UserNavbar from "../navbar/UserNavbar";
import { useAuth } from "../../context/AuthContext.jsx";

export default function Header() {
  const { isLoggedIn } = useAuth();

  return (
    <header className={Headercss.header}>
      <div className={Headercss.container}>
        <Logo />
        {isLoggedIn ? <UserNavbar /> : <PublicNavbar />}
      </div>
    </header>
  );
}
