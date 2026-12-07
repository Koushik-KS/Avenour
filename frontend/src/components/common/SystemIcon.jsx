import {
  FaBrain,
  FaDumbbell,
  FaHeartbeat,
  FaLungs,
  FaBone,
} from "react-icons/fa";
import { GiStomach } from "react-icons/gi";

export function SystemIcon({ systemId, className = "h-5 w-5" }) {
  switch (systemId) {
    case "muscular":
      return <FaDumbbell className={className} />;
    case "cardiovascular":
      return <FaHeartbeat className={className} />;
    case "respiratory":
      return <FaLungs className={className} />;
    case "digestive":
      return <GiStomach className={className} />;
    case "skeletal":
      return <FaBone className={className} />;
    case "nervous":
    default:
      return <FaBrain className={className} />;
  }
}
