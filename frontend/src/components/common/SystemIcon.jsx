import {
  FaBone,
  FaBrain,
  FaHeartbeat,
  FaLungs,
  FaShieldAlt,
} from "react-icons/fa";
import { FiSun, FiZap } from "react-icons/fi";
import { GiStomach } from "react-icons/gi";

export function SystemIcon({ systemId, className = "h-5 w-5" }) {
  switch (systemId) {
    case "cardiovascular":
      return <FaHeartbeat className={className} />;
    case "respiratory":
      return <FaLungs className={className} />;
    case "digestive":
      return <GiStomach className={className} />;
    case "nervous":
      return <FaBrain className={className} />;
    case "musculoskeletal":
      return <FaBone className={className} />;
    case "endocrine":
      return <FiZap className={className} />;
    case "immune":
      return <FaShieldAlt className={className} />;
    case "integumentary":
      return <FiSun className={className} />;
    default:
      return <FaHeartbeat className={className} />;
  }
}
