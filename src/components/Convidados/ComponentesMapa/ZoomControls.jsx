import { motion } from "framer-motion";
import { FaPlus, FaMinus } from "react-icons/fa";

export default function ZoomControls({ zoomIn, zoomOut, resetTransform }) {
  return (
    <div className="zoom-controls">
      <motion.button
        onClick={() => zoomIn(0.2)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-label="Zoom In"
      >
        <FaPlus />
      </motion.button>
      <motion.button
        onClick={() => zoomOut(0.2)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-label="Zoom Out"
      >
        <FaMinus />
      </motion.button>
      <motion.button
        onClick={() => resetTransform()}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-label="Reset Zoom"
      >
        Resetar
      </motion.button>
    </div>
  );
}