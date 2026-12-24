import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * useCountUp - Smooth animated counter with natural easing
 * @param {number} end - Target number to count to
 * @param {object} options - Configuration options
 * @param {number} options.start - Starting number (default: 0)
 * @param {number} options.duration - Animation duration in ms (default: 2000)
 * @param {number} options.delay - Delay before starting in ms (default: 0)
 * @param {string} options.easing - Easing function (default: 'easeOutExpo')
 * @param {number} options.decimals - Number of decimal places (default: 0)
 * @param {boolean} options.startOnMount - Start animation on mount (default: true)
 * @returns {object} { value, isAnimating, start, reset }
 */
export function useCountUp(end, options = {}) {
  const {
    start = 0,
    duration = 2000,
    delay = 0,
    easing = 'easeOutExpo',
    decimals = 0,
    startOnMount = true,
  } = options;

  const [value, setValue] = useState(start);
  const [isAnimating, setIsAnimating] = useState(false);
  const animationRef = useRef(null);
  const startTimeRef = useRef(null);
  const endValueRef = useRef(end);

  // Update ref when end changes
  useEffect(() => {
    endValueRef.current = end;
  }, [end]);

  // Smooth easing functions for natural motion
  const easingFunctions = {
    // Linear - constant speed
    linear: (t) => t,

    // Cubic easing
    easeIn: (t) => t * t * t,
    easeOut: (t) => 1 - Math.pow(1 - t, 3),
    easeInOut: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,

    // Exponential easing - very smooth, natural feel
    easeOutExpo: (t) => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
    easeInExpo: (t) => t === 0 ? 0 : Math.pow(2, 10 * t - 10),
    easeInOutExpo: (t) => {
      if (t === 0) return 0;
      if (t === 1) return 1;
      return t < 0.5
        ? Math.pow(2, 20 * t - 10) / 2
        : (2 - Math.pow(2, -20 * t + 10)) / 2;
    },

    // Quart easing - smooth acceleration/deceleration
    easeOutQuart: (t) => 1 - Math.pow(1 - t, 4),
    easeInQuart: (t) => t * t * t * t,
    easeInOutQuart: (t) => t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2,

    // Quint easing - even smoother
    easeOutQuint: (t) => 1 - Math.pow(1 - t, 5),
    easeInQuint: (t) => t * t * t * t * t,

    // Sine easing - gentle, wave-like
    easeOutSine: (t) => Math.sin((t * Math.PI) / 2),
    easeInSine: (t) => 1 - Math.cos((t * Math.PI) / 2),
    easeInOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,

    // Circ easing - circular motion feel
    easeOutCirc: (t) => Math.sqrt(1 - Math.pow(t - 1, 2)),
    easeInCirc: (t) => 1 - Math.sqrt(1 - Math.pow(t, 2)),

    // Back easing - slight overshoot for playful effect
    easeOutBack: (t) => {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },

    // Elastic easing - bouncy, spring-like
    easeOutElastic: (t) => {
      if (t === 0) return 0;
      if (t === 1) return 1;
      const c4 = (2 * Math.PI) / 3;
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
    },
  };

  const animate = useCallback((timestamp) => {
    if (!startTimeRef.current) {
      startTimeRef.current = timestamp;
    }

    const elapsed = timestamp - startTimeRef.current;
    const progress = Math.min(elapsed / duration, 1);
    const easeFn = easingFunctions[easing] || easingFunctions.easeOutExpo;
    const easedProgress = easeFn(progress);
    const currentValue = start + (endValueRef.current - start) * easedProgress;

    // Use precise rounding for smooth display
    const roundedValue = decimals > 0
      ? Math.round(currentValue * Math.pow(10, decimals)) / Math.pow(10, decimals)
      : Math.round(currentValue);

    setValue(roundedValue);

    if (progress < 1) {
      animationRef.current = requestAnimationFrame(animate);
    } else {
      setIsAnimating(false);
      // Ensure we end exactly at the target value
      setValue(decimals > 0
        ? Math.round(endValueRef.current * Math.pow(10, decimals)) / Math.pow(10, decimals)
        : Math.round(endValueRef.current)
      );
    }
  }, [duration, easing, start, decimals]);

  const startAnimation = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    startTimeRef.current = null;
    setValue(start);
    setIsAnimating(true);

    if (delay > 0) {
      const timeoutId = setTimeout(() => {
        animationRef.current = requestAnimationFrame(animate);
      }, delay);
      return () => clearTimeout(timeoutId);
    } else {
      animationRef.current = requestAnimationFrame(animate);
    }
  }, [animate, delay, start]);

  const reset = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    startTimeRef.current = null;
    setValue(start);
    setIsAnimating(false);
  }, [start]);

  useEffect(() => {
    if (startOnMount) {
      startAnimation();
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [end, startOnMount]); // Re-run when target value changes

  return { value, isAnimating, start: startAnimation, reset };
}
