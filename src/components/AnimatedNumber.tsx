import { animate, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

interface AnimatedNumberProps {
  value: number;
  className?: string;
}

export function AnimatedNumber({ value, className }: AnimatedNumberProps) {
  const prefersReduced = useReducedMotion();
  const motionVal = useMotionValue(value);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (prefersReduced) {
      motionVal.set(value);
      return;
    }

    const controls = animate(motionVal, value, {
      duration: 0.28,
      ease: "easeOut",
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });

    return () => controls.stop();
  }, [value, motionVal, prefersReduced]);

  return <span className={className}>{prefersReduced ? value : display}</span>;
}
