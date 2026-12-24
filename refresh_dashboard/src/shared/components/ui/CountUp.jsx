import { useCountUp } from '@/shared/hooks/useCountUp';

/**
 * CountUp - Smooth animated counter component
 *
 * @example
 * // Basic usage
 * <CountUp end={1500} />
 *
 * // With formatting
 * <CountUp end={25000} prefix="$" suffix="+" separator="," />
 *
 * // Custom duration and decimals
 * <CountUp end={99.99} duration={3000} decimals={2} />
 *
 * // Different easing options:
 * // - 'easeOutExpo' (default) - Fast start, smooth slow ending - most natural for counters
 * // - 'easeOutQuart' - Smooth deceleration
 * // - 'easeOutCirc' - Circular motion feel
 * // - 'easeOutBack' - Slight overshoot effect
 * // - 'easeOutElastic' - Bouncy, spring-like
 * // - 'easeOut' - Standard cubic ease out
 * // - 'linear' - Constant speed
 */
export function CountUp({
  end,
  start = 0,
  duration = 2000,
  delay = 0,
  decimals = 0,
  easing = 'easeOutExpo', // Changed default to exponential for smoother feel
  prefix = '',
  suffix = '',
  separator = ',',
  className = '',
}) {
  const { value } = useCountUp(end, {
    start,
    duration,
    delay,
    decimals,
    easing,
    startOnMount: true,
  });

  // Format number with thousand separators
  const formatNumber = (num) => {
    if (separator) {
      const parts = num.toString().split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, separator);
      return parts.join('.');
    }
    return num.toString();
  };

  return (
    <span className={className}>
      {prefix}{formatNumber(value)}{suffix}
    </span>
  );
}
