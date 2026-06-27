"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useMousePosition } from "../hooks/useMousePosition";

interface RobotProps {
  panelOpen: boolean;
  isNight: boolean;
  isDancing?: boolean;
  isCelebrating?: boolean;
  onCelebrationDone?: () => void;
  onHoverReaction?: () => void;
  playClickSound?: () => void;
  playBeepSound?: (freq?: number, dur?: number) => void;
  playWalkSound?: () => void;
  playWaveSound?: () => void;
}

export function Robot({
  panelOpen,
  isNight,
  isDancing = false,
  isCelebrating = false,
  onCelebrationDone,
  playBeepSound,
  playWalkSound,
  playWaveSound,
}: RobotProps) {
  const robotRef = useRef<HTMLDivElement>(null);
  const mouse = useMousePosition();
  
  // Interaction states
  const [isBlinking, setIsBlinking] = useState(false);
  const [isWaving, setIsWaving] = useState(false);
  const [isJumping, setIsJumping] = useState(false);
  const [isFootTapping, setIsFootTapping] = useState(false);
  const [isClose, setIsClose] = useState(false);
  const [randomTilt, setRandomTilt] = useState(0);

  // Mouse tracking timers for idle state
  const lastMouseMoveRef = useRef<number>(Date.now());
  const hoverTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Motion Values for Head & Eye tracking
  const headX = useMotionValue(0);
  const headY = useMotionValue(0);

  // Spring configuration for smooth tracking
  const springConfig = { stiffness: 100, damping: 20 };
  const springHeadX = useSpring(headX, springConfig);
  const springHeadY = useSpring(headY, springConfig);

  // Derive eye translations from head angles
  const eyeX = useTransform(springHeadX, (x) => (x / 30) * 8); // Max 8px horizontal translation
  const eyeY = useTransform(springHeadY, (y) => (y / 15) * 4); // Max 4px vertical translation

  // Track mouse coordinates and calculate angles relative to robot position
  useEffect(() => {
    lastMouseMoveRef.current = Date.now();
    setIsFootTapping(false);

    if (isDancing || typeof window === "undefined" || !robotRef.current) return;

    // Head tracking is disabled on mobile (screen width < 768px)
    if (window.innerWidth < 768) {
      headX.set(0);
      headY.set(0);
      return;
    }

    const rect = robotRef.current.getBoundingClientRect();
    const robotCenterX = rect.left + rect.width / 2;
    const robotCenterY = rect.top + rect.height / 2;

    const dx = mouse.x - robotCenterX;
    const dy = mouse.y - robotCenterY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Lean back and widen eyes when cursor gets very close (<100px)
    if (distance < 120) {
      setIsClose(true);
    } else {
      setIsClose(false);
    }

    // Calculate angles
    // Maximum rotation: ±30 degrees left/right, ±15 degrees up/down
    const angleX = Math.min(Math.max((dx / (window.innerWidth / 2)) * 30, -30), 30);
    const angleY = Math.min(Math.max((dy / (window.innerHeight / 2)) * 15, -15), 15);

    headX.set(angleX);
    headY.set(angleY);
  }, [mouse, isDancing, headX, headY]);

  // Jump reaction on click
  const triggerJump = () => {
    if (isJumping || isDancing) return;
    setIsJumping(true);
    if (playBeepSound) playBeepSound(800, 0.1);
    setTimeout(() => {
      setIsJumping(false);
    }, 400);
  };

  // Blinking loop (eyes close for 150ms every 6-10 seconds)
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      if (Math.random() > 0.3 && !isBlinking) {
        setIsBlinking(true);
        setTimeout(() => setIsBlinking(false), 150);
      }
    }, 6000);

    return () => clearInterval(blinkInterval);
  }, [isBlinking]);

  // Random head tilts every 8-15 seconds (only when not dancing/panel open)
  useEffect(() => {
    const tiltInterval = setInterval(() => {
      if (panelOpen || isDancing || isClose) return;
      const targetTilt = (Math.random() - 0.5) * 16; // Random tilt between -8 and +8 deg
      setRandomTilt(targetTilt);
      // Return to center after a short time
      setTimeout(() => setRandomTilt(0), 1200);
    }, 10000);

    return () => clearInterval(tiltInterval);
  }, [panelOpen, isDancing, isClose]);

  // Idle check timer for foot tapping (triggers after 20s of no mouse movement)
  useEffect(() => {
    const idleCheck = setInterval(() => {
      const idleTime = Date.now() - lastMouseMoveRef.current;
      if (idleTime > 20000 && !isDancing && !panelOpen) {
        setIsFootTapping(true);
      }
    }, 5000);

    return () => clearInterval(idleCheck);
  }, [isDancing, panelOpen]);

  // Play walking sound when panel opens/closes (which moves the robot)
  useEffect(() => {
    if (playWalkSound) {
      playWalkSound();
    }
  }, [panelOpen, playWalkSound]);

  // Wave trigger: Hovering robot for 2 seconds
  const handleMouseEnter = () => {
    if (isWaving || isDancing) return;
    hoverTimerRef.current = setTimeout(() => {
      setIsWaving(true);
      if (playWaveSound) playWaveSound();
      setTimeout(() => {
        setIsWaving(false);
      }, 1500);
    }, 2000);
  };

  const handleMouseLeave = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  // Celebration sequence: jump then wave
  useEffect(() => {
    if (!isCelebrating) return;
    setIsJumping(true);
    if (playBeepSound) playBeepSound(800, 0.15);
    setTimeout(() => {
      setIsJumping(false);
      setIsWaving(true);
      if (playWaveSound) playWaveSound();
      setTimeout(() => {
        setIsWaving(false);
        if (onCelebrationDone) onCelebrationDone();
      }, 2000);
    }, 700);
  }, [isCelebrating]);

  // Sound triggers on blink
  useEffect(() => {
    if (isBlinking && !isMuted() && playBeepSound) {
      playBeepSound(1200, 0.02);
    }
  }, [isBlinking]);

  const isMuted = () => false; // Dummy, playBeepSound internal check works

  // 3D transform templates for head
  const headTransform = useTransform(
    [springHeadX, springHeadY],
    ([x, y]: any[]) => `perspective(500px) rotateY(${x}deg) rotateX(${-y}deg) rotateZ(${randomTilt}deg)`
  );

  const robotStyles = {
    "--orange-light": isNight ? "#cc5200" : "#ff9d5c",
    "--orange-mid": isNight ? "#9a3412" : "#f97316",
    "--orange-dark": isNight ? "#4c0519" : "#b45309",
    
    "--white-light": isNight ? "#94a3b8" : "#fffbf0",
    "--white-mid": isNight ? "#475569" : "#f1f5f9",
    "--white-dark": isNight ? "#1e293b" : "#94a3b8",
    
    "--visor-light": isNight ? "#020617" : "#1e293b",
    "--visor-dark": isNight ? "#000000" : "#0f172a",
    
    "--eye-color": isNight ? "#38bdf8" : "#ffffff",
    "--eye-glow-color": isNight ? "rgba(56, 189, 248, 0.9)" : "rgba(255, 255, 255, 0.85)",
  } as React.CSSProperties;

  return (
    <div
      ref={robotRef}
      onClick={triggerJump}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative select-none pointer-events-auto cursor-pointer"
      style={{
        width: panelOpen ? "35vh" : "40vh",
        height: panelOpen ? "35vh" : "40vh",
        transition: "width 0.6s cubic-bezier(0.25, 0.8, 0.25, 1), height 0.6s cubic-bezier(0.25, 0.8, 0.25, 1)",
        ...robotStyles,
      }}
    >
      {/* Bioluminescent soft glow light on the floor (Only in night mode) */}
      <motion.div
        className="absolute bottom-[-15px] left-1/2 -translate-x-1/2 blur-2xl rounded-full"
        animate={{
          width: panelOpen ? ["28vh", "32vh", "28vh"] : ["32vh", "36vh", "32vh"],
          height: panelOpen ? ["3vh", "5vh", "3vh"] : ["4vh", "6vh", "4vh"],
          backgroundColor: isNight ? "rgba(56, 189, 248, 0.4)" : "rgba(251, 146, 60, 0.15)",
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Robot Shadow - static ground placement, no floating movement */}
      <div
        className="absolute bottom-[2px] left-1/2 -translate-x-1/2 bg-black/60 blur-[6px] rounded-full"
        style={{
          width: panelOpen ? "28vh" : "32vh",
          height: panelOpen ? "2.5vh" : "3.5vh",
          opacity: isJumping ? 0.25 : 0.75,
          transition: "width 0.6s, height 0.6s, opacity 0.4s",
        }}
      />

      {/* Main Robot SVG */}
      <motion.svg
        viewBox="0 0 200 200"
        className="w-full h-full drop-shadow-[0_12px_24px_rgba(0,0,0,0.35)]"
        animate={
          isDancing
            ? {
                y: [0, -15, 0, -15, 0],
                rotate: [0, -10, 10, -10, 0],
                scale: [1, 1.05, 0.95, 1.05, 1],
              }
            : isJumping
            ? {
                y: [0, -25, 5, -2, 0],
                scaleY: [1, 0.8, 1.15, 0.95, 1],
                scaleX: [1, 1.15, 0.85, 1.05, 1],
              }
            : isClose
            ? {
                y: 0,
                scale: 1.0,
              }
            : {
                y: 0,
              }
        }
        transition={
          isDancing
            ? { duration: 1.5, repeat: Infinity, ease: "easeInOut" }
            : isJumping
            ? { duration: 0.45, ease: "easeOut" }
            : { duration: 0.2 }
        }
      >
        <defs>
          {/* Subtle noise/worn metal texture filter */}
          <filter id="worn-texture" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" result="noise" />
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.08 0" />
            <feComposite operator="in" in2="SourceGraphic" />
          </filter>

          {/* Eye Glow Filter */}
          <filter id="eye-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          {/* Painterly Shading Gradients */}
          <linearGradient id="robot-orange" x1="0.85" y1="0.15" x2="0.15" y2="0.85">
            <stop offset="0%" stopColor="var(--orange-light)" />
            <stop offset="55%" stopColor="var(--orange-mid)" />
            <stop offset="100%" stopColor="var(--orange-dark)" />
          </linearGradient>

          <linearGradient id="robot-white" x1="0.85" y1="0.15" x2="0.15" y2="0.85">
            <stop offset="0%" stopColor="var(--white-light)" />
            <stop offset="60%" stopColor="var(--white-mid)" />
            <stop offset="100%" stopColor="var(--white-dark)" />
          </linearGradient>

          <linearGradient id="robot-visor" x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stopColor="var(--visor-light)" />
            <stop offset="100%" stopColor="var(--visor-dark)" />
          </linearGradient>

          <radialGradient id="eye-gradient" cx="45%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="var(--eye-color)" />
            <stop offset="100%" stopColor="rgba(255, 255, 255, 0)" />
          </radialGradient>

          {/* Dappled light filtering through the forest canopy overlay */}
          <linearGradient id="forest-dappled" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isNight ? "rgba(186, 230, 253, 0.15)" : "rgba(254, 243, 199, 0.24)"} />
            <stop offset="45%" stopColor="rgba(255, 255, 255, 0.05)" />
            <stop offset="75%" stopColor="rgba(0, 0, 0, 0.15)" />
            <stop offset="100%" stopColor={isNight ? "rgba(15, 23, 42, 0.5)" : "rgba(20, 30, 10, 0.4)"} />
          </linearGradient>
        </defs>

        {/* --- FEET & TREADS --- */}
        <g id="robot-feet">
          {/* Left Foot */}
          <rect x="55" y="162" width="35" height="18" rx="8" fill="url(#robot-white)" />
          <rect x="58" y="174" width="29" height="8" rx="3" fill="url(#robot-orange)" />

          {/* Right Foot with tap animation */}
          <motion.g
            style={{ transformOrigin: "90px 170px" }}
            animate={
              isFootTapping
                ? {
                    rotate: [0, -12, 0, -12, 0, 0],
                  }
                : {}
            }
            transition={{
              duration: 1.2,
              repeat: Infinity,
              repeatDelay: 1,
              ease: "easeInOut",
            }}
          >
            <rect x="110" y="162" width="35" height="18" rx="8" fill="url(#robot-white)" />
            <rect x="113" y="174" width="29" height="8" rx="3" fill="url(#robot-orange)" />
          </motion.g>
        </g>

        {/* --- LEGS --- */}
        <g id="robot-legs">
          <rect x="68" y="140" width="10" height="25" rx="4" fill="url(#robot-white)" />
          <rect x="122" y="140" width="10" height="25" rx="4" fill="url(#robot-white)" />
        </g>

        {/* --- RIGHT ARM --- */}
        <g id="robot-right-arm">
          {/* Shoulder */}
          <circle cx="158" cy="115" r="8" fill="url(#robot-orange)" />
          {/* Upper Arm */}
          <rect
            x="154"
            y="115"
            width="10"
            height="32"
            rx="5"
            fill="url(#robot-white)"
            transform="rotate(-15 158 115)"
          />
          {/* Forearm */}
          <rect
            x="146"
            y="140"
            width="8"
            height="24"
            rx="4"
            fill="url(#robot-white)"
            transform="rotate(-5 146 140)"
          />
          {/* Claw */}
          <path d="M 140,164 C 136,168 148,172 144,176" stroke="var(--white-dark)" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>

        {/* --- BODY --- */}
        <g id="robot-body" filter="url(#worn-texture)">
          {/* Torso Base */}
          <rect x="52" y="90" width="96" height="60" rx="24" fill="url(#robot-white)" stroke="none" />
          {/* Orange Chest Panel */}
          <rect x="64" y="100" width="72" height="36" rx="12" fill="url(#robot-orange)" />
          {/* Inner details / emblem */}
          <circle cx="100" cy="118" r="8" fill="url(#robot-white)" />
          <line x1="94" y1="118" x2="106" y2="118" stroke="var(--orange-mid)" strokeWidth="2.5" strokeLinecap="round" />
        </g>

        {/* --- LEFT ARM (Waving Arm) --- */}
        <motion.g
          id="robot-left-arm"
          style={{ transformOrigin: "42px 115px" }}
          animate={
            isDancing
              ? {
                  rotate: [0, -110, -30, -110, 0],
                }
              : isWaving
              ? {
                  rotate: [0, -85, -60, -85, -60, -85, -60, 0],
                }
              : {}
          }
          transition={
            isDancing
              ? { duration: 1.5, repeat: Infinity, ease: "easeInOut" }
              : { duration: 1.5, ease: "easeInOut" }
          }
        >
          {/* Shoulder */}
          <circle cx="42" cy="115" r="8" fill="url(#robot-orange)" />
          {/* Upper Arm */}
          <rect
            x="36"
            y="115"
            width="10"
            height="32"
            rx="5"
            fill="url(#robot-white)"
            transform="rotate(15 42 115)"
          />
          {/* Forearm */}
          <rect
            x="44"
            y="140"
            width="8"
            height="24"
            rx="4"
            fill="url(#robot-white)"
            transform="rotate(5 44 140)"
          />
          {/* Claw */}
          <path d="M 52,164 C 56,168 44,172 48,176" stroke="var(--white-dark)" strokeWidth="3" fill="none" strokeLinecap="round" />
        </motion.g>

        {/* --- NECK --- */}
        <g id="robot-neck">
          <rect x="92" y="70" width="16" height="24" rx="4" fill="var(--white-dark)" />
          {/* Neck ribs */}
          <line x1="92" y1="76" x2="108" y2="76" stroke="var(--white-mid)" strokeWidth="2.5" />
          <line x1="92" y1="82" x2="108" y2="82" stroke="var(--white-mid)" strokeWidth="2.5" />
        </g>

        {/* --- HEAD --- */}
        <motion.g
          id="robot-head"
          style={{
            transformOrigin: "100px 72px",
            transform: headTransform,
          }}
          filter="url(#worn-texture)"
        >
          {/* Helmet Base (White) */}
          <rect x="42" y="16" width="116" height="74" rx="37" fill="url(#robot-white)" stroke="none" />
          
          {/* Orange Helmet Stripe */}
          <rect x="90" y="16" width="20" height="28" fill="url(#robot-orange)" />
          
          {/* Visor Area (Dark Glass) */}
          <rect x="52" y="36" width="96" height="38" rx="19" fill="url(#robot-visor)" />
          
          {/* Eyes Group (moves slightly independently) */}
          <motion.g style={{ x: eyeX, y: eyeY }}>
            {/* Left Eye */}
            <motion.circle
              cx="78"
              cy="55"
              r={isClose ? 11 : 9}
              fill="url(#eye-gradient)"
              filter="url(#eye-glow)"
              animate={{
                scaleY: isBlinking ? 0.05 : 1,
                opacity: isNight ? [0.8, 1, 0.8] : [0.9, 1, 0.9],
              }}
              transition={{
                scaleY: { duration: 0.1 },
                opacity: { duration: 2.5, repeat: Infinity, ease: "easeInOut" },
              }}
            />
            {/* Left Eye Inner Lens */}
            <circle cx="78" cy="55" r="3.5" fill="#ffffff" opacity="0.9" />

            {/* Right Eye */}
            <motion.circle
              cx="122"
              cy="55"
              r={isClose ? 11 : 9}
              fill="url(#eye-gradient)"
              filter="url(#eye-glow)"
              animate={{
                scaleY: isBlinking ? 0.05 : 1,
                opacity: isNight ? [0.8, 1, 0.8] : [0.9, 1, 0.9],
              }}
              transition={{
                scaleY: { duration: 0.1 },
                opacity: { duration: 2.5, repeat: Infinity, ease: "easeInOut" },
              }}
            />
            {/* Right Eye Inner Lens */}
            <circle cx="122" cy="55" r="3.5" fill="#ffffff" opacity="0.9" />
          </motion.g>
        </motion.g>

        {/* Ambient forest shadows / warm light dappled overlay for painterly integration */}
        <rect width="200" height="200" fill="url(#forest-dappled)" style={{ mixBlendMode: "overlay", pointerEvents: "none" }} />
      </motion.svg>
    </div>
  );
}
