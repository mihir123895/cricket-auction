import { motion } from 'framer-motion';

export default function FullStripSoldAnimation() {
  const gifPositions = [
    { left: '5%', delay: 0 },
    { left: '15%', delay: 0.1 },
    { left: '25%', delay: 0.2 },
    { left: '35%', delay: 0.3 },
    { left: '45%', delay: 0.4 },
    { left: '55%', delay: 0.5 },
    { left: '65%', delay: 0.6 },
    { left: '75%', delay: 0.7 },
    { left: '85%', delay: 0.8 },
    { left: '95%', delay: 0.9 },
  ];

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'transparent',
      pointerEvents: 'none',
      zIndex: 200,
      overflow: 'hidden'
    }}>
      {/* TOP ROW GIFs */}
      {gifPositions.map((pos, idx) => (
        <motion.div
          key={`top-${idx}`}
          initial={{ opacity: 0, y: -100, scale: 0.5 }}
          animate={{ opacity: 1, y: 20, scale: 1 }}
          exit={{ opacity: 0, y: -100, scale: 0.5 }}
          transition={{ duration: 0.8, delay: pos.delay }}
          style={{
            position: 'fixed',
            left: pos.left,
            top: '10%',
            zIndex: 200,
            pointerEvents: 'none'
          }}
        >
          <img 
            src="/sold.gif" 
            alt="sold" 
            style={{
              width: '80px',
              height: '80px',
              objectFit: 'contain',
              filter: 'drop-shadow(0 0 15px rgba(34, 197, 94, 0.9))'
            }}
          />
        </motion.div>
      ))}

      {/* BOTTOM ROW GIFs */}
      {gifPositions.map((pos, idx) => (
        <motion.div
          key={`bottom-${idx}`}
          initial={{ opacity: 0, y: 100, scale: 0.5 }}
          animate={{ opacity: 1, y: -20, scale: 1 }}
          exit={{ opacity: 0, y: 100, scale: 0.5 }}
          transition={{ duration: 0.8, delay: pos.delay }}
          style={{
            position: 'fixed',
            left: pos.left,
            bottom: '10%',
            zIndex: 200,
            pointerEvents: 'none'
          }}
        >
          <img 
            src="/sold.gif" 
            alt="sold" 
            style={{
              width: '80px',
              height: '80px',
              objectFit: 'contain',
              filter: 'drop-shadow(0 0 15px rgba(34, 197, 94, 0.9))'
            }}
          />
        </motion.div>
      ))}
    </div>
  );
}
