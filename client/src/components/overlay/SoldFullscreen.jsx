import { motion } from "framer-motion";
import { useEffect, useState } from "react";

export default function SoldFullscreen({ data }) {
  if (!data) return null;

  const { player, team, soldPrice } = data;
  const [confetti, setConfetti] = useState([]);

  // Generate confetti once on mount
  useEffect(() => {
    setConfetti([...Array(20)].map((_, i) => ({
      id: i,
      x: (Math.random() - 0.5) * 800,
      y: (Math.random() - 0.5) * 800,
      color: ["#FFD700", "#FFED4E", "#FFA500", "#00FF00"][Math.floor(Math.random() * 4)],
    })));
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
        background: "linear-gradient(135deg, #00c853 0%, #009624 50%, #006400 100%)",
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

      {/* CONFETTI BURST */}
      {confetti.map((particle) => (
        <motion.div
          key={particle.id}
          initial={{
            x: 0,
            y: 0,
            opacity: 1,
            scale: 1,
          }}
          animate={{
            x: particle.x,
            y: particle.y,
            opacity: 0,
            scale: 0,
          }}
          transition={{
            duration: 2,
            ease: "easeOut",
          }}
          style={{
            position: "absolute",
            width: "16px",
            height: "16px",
            borderRadius: "50%",
            background: particle.color,
            top: "50%",
            left: "50%",
            pointerEvents: "none",
          }}
        />
      ))}

      {/* MAIN CONTENT */}
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        style={{
          textAlign: "center",
          color: "#fff",
          position: "relative",
          zIndex: 10,
        }}
      >
        {/* BIG SOLD STAMP */}
        <motion.div
          initial={{ scale: 0, rotateZ: -45 }}
          animate={{ scale: 1, rotateZ: 0 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
          style={{
            fontSize: "180px",
            fontWeight: 900,
            color: "#FFD700",
            letterSpacing: "10px",
            textShadow: "0 0 40px rgba(255, 215, 0, 1), 0 0 80px rgba(255, 215, 0, 0.5), inset 0 0 20px rgba(0, 0, 0, 0.3)",
            margin: 0,
            lineHeight: 1,
            WebkitTextStroke: "3px rgba(255, 255, 255, 0.3)",
          }}
        >
          ✓ SOLD
        </motion.div>

        {/* PLAYER INFO */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          style={{ marginTop: 30 }}
        >
          <h2
            style={{
              fontSize: "52px",
              fontWeight: 800,
              margin: "0 0 10px 0",
              color: "#ffffff",
              textShadow: "0 2px 10px rgba(0, 0, 0, 0.3)",
            }}
          >
            {player?.name || "PLAYER"}
          </h2>
          <p
            style={{
              fontSize: "18px",
              margin: 0,
              color: "#E8F5E9",
              opacity: 0.9,
            }}
          >
            Age: {player?.age || "—"}
          </p>
        </motion.div>

        {/* TEAM + PRICE */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.9 }}
          style={{
            marginTop: 40,
            padding: "25px 40px",
            background: "rgba(255, 255, 255, 0.15)",
            borderRadius: "20px",
            border: "3px solid rgba(255, 255, 255, 0.3)",
            backdropFilter: "blur(10px)",
          }}
        >
          {team?.logo && (
            <motion.img
              src={team.logo}
              alt={team?.name}
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              style={{
                width: 100,
                height: 100,
                marginBottom: 15,
                objectFit: "contain",
                filter: "drop-shadow(0 4px 12px rgba(255, 255, 255, 0.2))",
              }}
            />
          )}
          <h3
            style={{
              fontSize: "40px",
              fontWeight: 900,
              margin: "0 0 12px 0",
              color: "#ffffff",
            }}
          >
            {team?.name || "TEAM"}
          </h3>
          <motion.p
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            style={{
              fontSize: "48px",
              fontWeight: 900,
              color: "#FFD700",
              margin: 0,
              textShadow: "0 0 20px rgba(255, 215, 0, 0.6)",
            }}
          >
            ₹ {soldPrice ? Math.round(soldPrice / 100000) + " L" : "—"}
          </motion.p>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
