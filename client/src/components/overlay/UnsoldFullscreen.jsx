import { motion } from "framer-motion";
import { useEffect, useState } from "react";

export default function UnsoldFullscreen({ data }) {
  if (!data) return null;

  const { player } = data;
  const [mounted, setMounted] = useState(false);

  // Trigger animation only after mount
  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <motion.div
      initial={{ scale: 1.3, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.8, opacity: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      style={{
        position: "fixed",
        inset: 0,
        background: "linear-gradient(135deg, #CC0000 0%, #660000 50%, #330000 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        pointerEvents: "auto",
        overflow: "hidden",
      }}
    >
      {/* BACKGROUND ANIMATION */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
        }}
        style={{
          position: "absolute",
          width: "300px",
          height: "300px",
          borderRadius: "50%",
          background: "rgba(255, 255, 255, 0.1)",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
        }}
      />

      {/* SHAKE EFFECT WRAPPER */}
      {mounted && (
        <motion.div
          animate={{
            x: [0, -20, 20, -20, 20, -10, 10, 0],
            rotateZ: [0, -3, 3, -3, 3, -1, 1, 0],
          }}
          transition={{
            duration: 0.6,
          }}
          style={{
            position: "relative",
            zIndex: 10,
            textAlign: "center",
            color: "#fff",
          }}
        >
          {/* BIG UNSOLD STAMP */}
          <motion.div
            initial={{ scale: 0, rotateZ: 45 }}
            animate={{ scale: 1, rotateZ: 0 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
            style={{
              fontSize: "160px",
              fontWeight: 900,
              color: "#FF4444",
              letterSpacing: "8px",
              textShadow: "0 0 40px rgba(255, 68, 68, 1), 0 0 80px rgba(255, 68, 68, 0.5), inset 0 0 20px rgba(0, 0, 0, 0.5)",
              margin: 0,
              lineHeight: 1,
              WebkitTextStroke: "2px rgba(255, 255, 255, 0.4)",
            }}
          >
            ✗ UNSOLD
          </motion.div>

          {/* PLAYER INFO */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            style={{ marginTop: 40 }}
          >
            <h2
              style={{
                fontSize: "48px",
                fontWeight: 800,
                margin: "0 0 10px 0",
                color: "#ffffff",
                textShadow: "0 2px 10px rgba(0, 0, 0, 0.4)",
              }}
            >
              {player?.name || "PLAYER"}
            </h2>
            <p
              style={{
                fontSize: "18px",
                margin: 0,
                color: "#FFD0D0",
                opacity: 0.9,
              }}
            >
              Age: {player?.age || "—"}
            </p>
          </motion.div>

          {/* MESSAGE */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.8 }}
            style={{
              marginTop: 50,
              padding: "20px 40px",
              background: "rgba(255, 255, 255, 0.1)",
              borderRadius: "15px",
              border: "2px solid rgba(255, 255, 255, 0.3)",
            }}
          >
            <p
              style={{
                fontSize: "24px",
                fontStyle: "italic",
                color: "#FFB0B0",
                margin: 0,
                fontWeight: 500,
              }}
            >
              Better Luck Next Time! 🙏
            </p>
          </motion.div>
        </motion.div>
      )}
    </motion.div>
  );
}
