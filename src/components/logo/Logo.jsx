import Logocss from "./Logo.module.css";
import LogoImage from "../../assets/images/Logo.png";
import { Link } from "react-router-dom";

export default function Logo() {
  return (
    <div className={Logocss.logo}>
      <Link to="/">
        <img src={LogoImage} alt="BusRoute" className={Logocss.image} />
      </Link>
    </div>
  );
}
