"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  shape: "circle" | "star";
  angle: number;
  velocity: number;
}

interface ConfettiProps {
  active: boolean;
  onComplete?: () => void;
}

export function Confetti({ active, onComplete }: ConfettiProps) {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (!active) {
      setParticles([]);
      return;
    }

    const colors = ["#FF6B35", "#F5F5F5"];

    const newParticles: Particle[] = Array.from({ length: 25 }).map((_, i) => ({
      id: i,
      x: 50 + (Math.random() - 0.5) * 20,
      y: 50 + (Math.random() - 0.5) * 10,
      size: 3 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      shape: Math.random() > 0.5 ? "circle" : "star",
      angle: Math.random() * 360,
      velocity: 80 + Math.random() * 120,
    }));

    setParticles(newParticles);

    if (onComplete) {
      setTimeout(onComplete, 1500);
    }
  }, [active]);

  return (
    <AnimatePresence>
      {particles.length > 0 && (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
          {particles.map((p) => (
            <motion.div
              key={p.id}
              className="absolute"
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              initial={{ opacity: 1, scale: 1 }}
              animate={{
                opacity: [1, 1, 0],
                scale: [1, 1.5, 0],
                x: Math.cos((p.angle * Math.PI) / 180) * p.velocity,
                y: Math.sin((p.angle * Math.PI) / 180) * p.velocity + 50,
                rotate: [0, p.angle * 3],
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.5, ease: "easeOut" }}
            >
              {p.shape === "star" ? (
                <svg width={p.size * 2} height={p.size * 2} viewBox="0 0 20 20" fill={p.color}>
                  <polygon points="10,0 13,7 20,7 14,12 16,20 10,15 4,20 6,12 0,7 7,7" />
                </svg>
              ) : (
                <div
                  style={{
                    width: p.size,
                    height: p.size,
                    borderRadius: "50%",
                    backgroundColor: p.color,
                  }}
                />
              )}
            </motion.div>
          ))}
        </div>
      )}
    </AnimatePresence>
  );
}
