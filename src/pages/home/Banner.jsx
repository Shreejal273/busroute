import Search from "../../components/search/Search";
import HeroImage from "../../assets/images/hero.png";

import Bannercss from "./Banner.module.css";

export default function Banner() {
  return (
    <section className={Bannercss.banner}>
      <div className={Bannercss.hero}>
        <img
          src={HeroImage}
          alt="Bus travelling through the mountains of Nepal"
          className={Bannercss.heroImage}
        />

        <div className={Bannercss.content}>
          <span className={Bannercss.eyebrow}>
            BUSROUTE · TRAVEL ACROSS NEPAL
          </span>

          <h1>
            Book your journey
            <br />
            <span>with confidence.</span>
          </h1>

          <p>
            Search buses, compare schedules, choose your seat,
            <br />
            and travel comfortably across Nepal.
          </p>
        </div>

        <div className={Bannercss.searchWrapper}>
          <Search />
        </div>
      </div>
    </section>
  );
}
