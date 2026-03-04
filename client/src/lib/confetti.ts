import confetti from "canvas-confetti";

/** Fire a celebration confetti burst — call after completing a course/path/assessment */
export function celebrateCompletion() {
  // First burst
  confetti({
    particleCount: 80,
    spread: 70,
    origin: { y: 0.6, x: 0.5 },
    colors: ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"],
  });

  // Second delayed burst from sides
  setTimeout(() => {
    confetti({
      particleCount: 40,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.65 },
      colors: ["#3b82f6", "#10b981", "#f59e0b"],
    });
    confetti({
      particleCount: 40,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.65 },
      colors: ["#8b5cf6", "#ec4899", "#f59e0b"],
    });
  }, 200);
}

/** Subtle success sparkle — for smaller achievements like badge earn */
export function sparkleSuccess() {
  confetti({
    particleCount: 30,
    spread: 40,
    startVelocity: 20,
    origin: { y: 0.5, x: 0.5 },
    colors: ["#3b82f6", "#10b981"],
    gravity: 0.8,
    scalar: 0.8,
  });
}
