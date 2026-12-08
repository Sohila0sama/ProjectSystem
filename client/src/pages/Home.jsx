import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import HeroArt from "../components/HeroArt";
import Items from "./Items";
import {
  BackpackIcon, BookIcon, LaptopIcon, PencilIcon, PinIcon, ShieldIcon, StarIcon, TagIcon,
} from "../components/icons";
import { CATEGORIES } from "../utils/listingOptions";
import "../components/ui.css";
import "./Home.css";
import { useDocumentTitle } from "../utils/useDocumentTitle";

const CATEGORY_ICONS = {
  Textbooks: BookIcon,
  Electronics: LaptopIcon,
  Stationery: PencilIcon,
  Supplies: BackpackIcon,
};

const PERKS = [
  { Icon: ShieldIcon, title: "Students only", text: "Sign up with your university email." },
  { Icon: TagIcon, title: "Free to list", text: "Post an item in under a minute." },
  { Icon: PinIcon, title: "Meet on campus", text: "Agree on a pickup spot with the seller." },
  { Icon: StarIcon, title: "Rate every deal", text: "Leave a review for the listing you bought." },
];

/** Start page: intro, category shortcuts, then the products with search and filters. */
export default function Home() {
  useDocumentTitle("Browse");
  const { hash, search } = useLocation();

  // Search box, category links and "Shop now" all land on the listings.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
  }, [hash, search]);

  return (
    <>
      <section className="hero">
        <div className="hero__inner">
          <div className="hero__art">
            <HeroArt />
          </div>

          <div className="hero__text">
            <p className="hero__eyebrow">Students only</p>
            <h1>
              Buy &amp; sell
              <span>on your campus</span>
            </h1>
            <Link to="/#listings" className="btn">Shop now &rarr;</Link>
          </div>
        </div>
      </section>

      <div className="home-container">
        <ul className="categories" aria-label="Shop by category">
          {CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICONS[category] ?? BackpackIcon;
            return (
              <li key={category}>
                <Link to={`/?category=${encodeURIComponent(category)}#listings`} className="category-link">
                  <Icon size={64} />
                  <span>{category}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <section className="home-section" id="listings" aria-labelledby="listings-title">
          <div className="section-title">
            <h2 id="listings-title">Latest listings</h2>
            <Link to="/create-item" className="btn">Sell an item &rarr;</Link>
          </div>
          <Items />
        </section>

        <ul className="perks">
          {PERKS.map(({ Icon, title, text }) => (
            <li key={title} className="perk">
              <span className="perk__icon"><Icon size={26} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </div>

      <section className="cta">
        <h2>
          Got something you don&rsquo;t need?
          <span>Sell it on campus</span>
        </h2>
        <Link to="/create-item" className="btn btn--primary">Sell an item &rarr;</Link>
      </section>
    </>
  );
}
