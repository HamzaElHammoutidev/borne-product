import React from 'react';
import './progress.css';

export interface ProgressProps {
  /**
   * Current progress value (0-100)
   */
  value: number;
  /**
   * Maximum value (default: 100)
   */
  max?: number;
  /**
   * Size variant of the progress bar
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * Color variant of the progress bar
   */
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
  /**
   * Whether to show the progress percentage
   */
  showPercentage?: boolean;
  /**
   * Whether to show a label
   */
  label?: string;
  /**
   * Whether the progress bar is animated
   */
  animated?: boolean;
  /**
   * Whether the progress bar is striped
   */
  striped?: boolean;
  /**
   * Custom className for styling
   */
  className?: string;
  /**
   * Custom styles
   */
  style?: React.CSSProperties;
  /**
   * ARIA label for accessibility
   */
  'aria-label'?: string;
  /**
   * ARIA describedby for accessibility
   */
  'aria-describedby'?: string;
}

export const Progress: React.FC<ProgressProps> = ({
  value,
  max = 100,
  size = 'md',
  variant = 'default',
  showPercentage = false,
  label,
  animated = false,
  striped = false,
  className = '',
  style,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedby,
}) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
  
  const progressClasses = [
    'progress',
    `progress--${size}`,
    `progress--${variant}`,
    animated && 'progress--animated',
    striped && 'progress--striped',
    className,
  ].filter(Boolean).join(' ');

  const barClasses = [
    'progress__bar',
    `progress__bar--${variant}`,
    animated && 'progress__bar--animated',
    striped && 'progress__bar--striped',
  ].filter(Boolean).join(' ');

  return (
    <div className={progressClasses} style={style}>
      {(label || showPercentage) && (
        <div className="progress__header">
          {label && <span className="progress__label">{label}</span>}
          {showPercentage && (
            <span className="progress__percentage">
              {Math.round(percentage)}%
            </span>
          )}
        </div>
      )}
      
      <div
        className="progress__track"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={ariaLabel || `Progress: ${Math.round(percentage)}%`}
        aria-describedby={ariaDescribedby}
      >
        <div
          className={barClasses}
          style={{
            width: `${percentage}%`,
            transition: animated ? 'width 0.3s ease-in-out' : 'none',
          }}
        />
      </div>
    </div>
  );
};

export default Progress;