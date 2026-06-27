"use client";

import { useEffect, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useMousePosition } from "../hooks/useMousePosition";

interface ForestBackgroundProps {
  isNight: boolean;
}

export function ForestBackground({ isNight }: ForestBackgroundProps) {
  const mouse = useMousePosition();
  const { scrollY } = useScroll();

  // Scroll parallax for foreground leaves and midground
  const foregroundY = useTransform(scrollY, [0, 1000], [0, -120]);
  const midgroundY = useTransform(scrollY, [0, 1000], [0, -50]);

  // Mouse parallax (very subtle shifts)
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === "undefined" || window.innerWidth < 768) return;
    
    // Calculate offset based on cursor position relative to screen center
    const dx = (mouse.x - window.innerWidth / 2) / (window.innerWidth / 2);
    const dy = (mouse.y - window.innerHeight / 2) / (window.innerHeight / 2);
    
    setMouseOffset({
      x: dx * 15, // Max 15px horizontal shift
      y: dy * 10, // Max 10px vertical shift
    });
  }, [mouse]);

  // Generate deterministic particles for ambient motes/fireflies
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; size: number; delay: number; duration: number }>>([]);

  useEffect(() => {
    const temp = Array.from({ length: 30 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100, // percentage
      y: Math.random() * 100, // percentage
      size: 2 + Math.random() * 5, // 2px to 7px
      delay: Math.random() * -20, // negative delay so they start immediately
      duration: 15 + Math.random() * 15, // 15s to 30s
    }));
    setParticles(temp);
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden select-none pointer-events-none z-0">
      {/* --- BASE FOREST IMAGES (Cross-Fading) --- */}
      {/* Morning Forest (Base) */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-transform duration-700 ease-out scale-105"
        style={{ 
          backgroundImage: "url('/forest_morning.png')",
          transform: `translate(${mouseOffset.x * 0.2}px, ${mouseOffset.y * 0.2}px)`
        }}
      />

      {/* Night Forest (Overlay with 2s crossfade - same image but filtered) */}
      <motion.div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-105"
        initial={{ opacity: 0 }}
        animate={{ opacity: isNight ? 1 : 0 }}
        transition={{ duration: 2.0, ease: "easeInOut" }}
        style={{ 
          backgroundImage: "url('/forest_morning.png')",
          filter: "brightness(0.24) contrast(1.15) saturate(0.6) hue-rotate(15deg)",
          transform: `translate(${mouseOffset.x * 0.2}px, ${mouseOffset.y * 0.2}px)`
        }}
      />

      {/* --- GOD RAYS (Pulsing - gold by day, blue-silver by night) --- */}
      <motion.div 
        className="absolute inset-0 mix-blend-screen pointer-events-none"
        animate={{ 
          opacity: isNight ? [0.15, 0.25, 0.15] : [0.2, 0.35, 0.2],
        }}
        transition={{ 
          duration: 6, 
          repeat: Infinity, 
          ease: "easeInOut" 
        }}
      >
        <svg viewBox="0 0 1440 900" className="w-full h-full">
          {/* Day: warm gold / Night: cool blue-silver */}
          <g fill={isNight ? "rgba(186, 230, 253, 0.1)" : "rgba(254, 243, 199, 0.15)"}>
            {/* God Ray 1 */}
            <polygon points="150,0 350,0 700,900 450,900" filter="blur(40px)" />
            {/* God Ray 2 */}
            <polygon points="500,0 750,0 1200,900 900,900" filter="blur(50px)" />
            {/* God Ray 3 */}
            <polygon points="950,0 1150,0 1440,700 1300,900" filter="blur(65px)" />
          </g>
        </svg>
      </motion.div>

      {/* --- BIOLUMINESCENT PLANTS (Night ground level only) --- */}
      <motion.div
        className="absolute inset-0 pointer-events-none z-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: isNight ? 0.85 : 0 }}
        transition={{ duration: 2.0, ease: "easeInOut" }}
      >
        <svg viewBox="0 0 1440 900" className="w-full h-full">
          {/* Glowing mushrooms on the bottom left */}
          <g className="filter drop-shadow-[0_0_10px_rgba(56,189,248,0.85)] fill-sky-400">
            <path d="M 80,880 Q 80,840 95,830 Q 110,840 110,880" />
            <path d="M 95,830 Q 95,815 105,820 Q 115,815 115,830" />
            <circle cx="95" cy="850" r="2.5" className="fill-sky-100" />
            <circle cx="102" cy="860" r="1.5" className="fill-sky-100" />
            
            <path d="M 120,890 Q 120,860 130,855 Q 140,860 140,890" />
            <circle cx="130" cy="875" r="2" className="fill-sky-100" />
          </g>
          {/* Glowing ferns / broadleaves on the bottom right */}
          <g className="filter drop-shadow-[0_0_14px_rgba(34,197,94,0.75)] stroke-emerald-400 fill-none" strokeWidth="2.5" strokeLinecap="round">
            <path d="M 1300,900 Q 1280,820 1200,800" />
            <path d="M 1280,820 Q 1250,830 1260,850" />
            <path d="M 1260,810 Q 1220,820 1235,840" />
            
            <path d="M 1350,900 Q 1340,810 1270,780" />
            <path d="M 1340,815 Q 1310,825 1320,845" />
            <path d="M 1315,800 Q 1280,805 1290,825" />
          </g>
          {/* Glowing blue orbs / flowers scattered along ground */}
          <g className="filter drop-shadow-[0_0_8px_rgba(129,140,248,0.7)] fill-indigo-400">
            <circle cx="450" cy="885" r="3.5" />
            <circle cx="780" cy="890" r="2.5" />
            <circle cx="1020" cy="880" r="4" />
          </g>
        </svg>
      </motion.div>

      {/* --- DRIFTING CANOPY MIST --- */}
      <div className="absolute inset-0 pointer-events-none mix-blend-screen">
        {/* Mist Layer 1 */}
        <motion.div
          className="absolute top-1/4 left-[-20%] w-[140%] h-[30%] opacity-20 blur-3xl bg-gradient-to-r from-transparent via-emerald-100/30 to-transparent"
          animate={{ x: ["0%", "15%", "0%"] }}
          transition={{ duration: 40, repeat: Infinity, ease: "easeInOut" }}
        />
        {/* Mist Layer 2 (Night Bioluminescent Mist) */}
        <motion.div
          className="absolute bottom-10 left-[-20%] w-[140%] h-[40%] blur-3xl"
          animate={{ 
            opacity: isNight ? [0.1, 0.25, 0.1] : 0,
            x: ["0%", "-10%", "0%"] 
          }}
          transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
          style={{
            background: "radial-gradient(circle, rgba(56,189,248,0.15) 0%, transparent 70%)"
          }}
        />
      </div>

      {/* --- FLOATING PARTICLES (Dust Motes / Golden Fireflies) --- */}
      <div className="absolute inset-0 pointer-events-none z-10">
        {particles.map((p) => (
          <motion.div
            key={p.id}
            className="absolute rounded-full"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.size,
              height: p.size,
              boxShadow: isNight 
                ? "0 0 10px rgba(251, 191, 36, 0.85), 0 0 4px rgba(245, 158, 11, 0.55)"
                : "0 0 4px rgba(251, 146, 60, 0.4)",
            }}
            animate={{
              y: ["0vh", "-100vh"],
              x: ["0vw", `${(p.id % 5) - 2}vw`, "0vw"],
              opacity: isNight 
                ? [0, 0.75, 1, 0.75, 0] // fireflies fade and blink
                : [0, 0.4, 0.6, 0.4, 0], // dust motes float quietly
              backgroundColor: isNight 
                ? "rgb(251, 191, 36)" // Warm gold firefly
                : "rgb(254, 215, 170)", // Warm dust mote
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        ))}
      </div>

      {/* --- FOREGROUND LEAVES (Parallax Layer) --- */}
      <motion.div
        className="absolute inset-0 pointer-events-none z-20 w-full h-full"
        style={{ 
          y: foregroundY,
          x: mouseOffset.x * -0.5, // Shift opposite to cursor to enhance depth
          translateY: mouseOffset.y * -0.3
        }}
      >
        <svg viewBox="0 0 1440 900" className="w-full h-full fill-emerald-950/80 stroke-emerald-900/40">
          {/* Top-Left Hanging Branch / Leaves */}
          <path d="M 0,0 C 150,50 300,100 450,50 C 400,120 300,180 150,160 C 100,200 50,220 0,250 Z" />
          <path d="M 120,40 C 220,100 280,120 380,80 C 350,140 250,150 180,130 C 120,160 50,180 20,190" strokeWidth="2" />
          
          {/* Top-Right Hanging Branch / Leaves */}
          <path d="M 1440,0 C 1300,60 1150,110 980,70 C 1040,140 1140,190 1280,150 C 1340,190 1390,210 1440,240 Z" />
          <path d="M 1320,45 C 1220,95 1160,115 1060,85 C 1090,135 1190,145 1260,125 C 1320,155 1390,175 1420,185" strokeWidth="2" />

          {/* Bottom-Left Shrub overlay */}
          <path d="M -50,950 C 50,850 150,800 280,820 C 250,900 150,950 -50,1000 Z" />
          
          {/* Bottom-Right Shrub overlay */}
          <path d="M 1490,950 C 1390,850 1290,800 1160,820 C 1190,900 1290,950 1490,1000 Z" />
        </svg>
      </motion.div>
    </div>
  );
}
