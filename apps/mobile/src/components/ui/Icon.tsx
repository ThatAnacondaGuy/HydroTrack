import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme';

// Stroke icons drawn on a 24 x 24 grid, the same ones as the app design.
const ICONS = {
  home: ['M3 10.5 12 3l9 7.5', 'M5 9.5V21h14V9.5'],
  insights: ['M5 20V11', 'M11 20V5', 'M17 20v-6', 'M3 20h18'],
  tap: ['M3 9h9a5 5 0 0 1 5 5v1', 'M7 5h6', 'M10 5v4', 'M18.5 19.5c0 1-.7 1.7-1.5 1.7s-1.5-.7-1.5-1.7c0-.9 1.5-2.5 1.5-2.5s1.5 1.6 1.5 2.5z'],
  trophy: ['M8 21h8', 'M12 17v4', 'M7 4h10v5a5 5 0 0 1-10 0V4z', 'M17 6h3v2a3 3 0 0 1-3 3', 'M7 6H4v2a3 3 0 0 0 3 3'],
  user: ['M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0z', 'M4 21a8 8 0 0 1 16 0'],
  bell: ['M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8', 'M10.3 21a1.94 1.94 0 0 0 3.4 0'],
  chevronRight: ['m9 6 6 6-6 6'],
  back: ['m15 6-6 6 6 6'],
  arrowRight: ['M5 12h14', 'm13 6 6 6-6 6'],
  supply: ['M2 14c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0', 'M2 19c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0', 'M12 3v6', 'M9.5 6.5 12 9l2.5-2.5'],
  valve: ['M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0z', 'M12 3v6', 'M8 3h8', 'M2 13h6', 'M16 13h6'],
  shield: ['M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z'],
  shieldCheck: ['M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z', 'm9 12 2 2 4-4'],
  check: ['M20 6 9 17l-5-5'],
  plus: ['M5 12h14', 'M12 5v14'],
  minus: ['M5 12h14'],
  close: ['M18 6 6 18', 'm6 6 12 12'],
  moon: ['M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z'],
  flask: ['M9 3h6', 'M10 3v6.5L5 18a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3L14 9.5V3', 'M7.5 15h9'],
  gauge: ['M4 16a8 8 0 1 1 16 0', 'm12 16 3.5-3.5'],
  timer: ['M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0z', 'M12 9v4l2.5 2.5', 'M9 2h6'],
  lock: ['M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z', 'M8 11V7a4 4 0 0 1 8 0v4'],
  eye: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z', 'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'],
  building: ['M3 21h18', 'M5 21V8l5-3v16', 'M10 21V10l9 3v8', 'M14 15h2', 'M14 18h2'],
  sliders: ['M4 7h9', 'M17 7h3', 'M4 17h3', 'M11 17h9', 'M17 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0z', 'M11 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0z'],
  sun: ['M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z', 'M12 2v2', 'M12 20v2', 'm4.9 4.9 1.4 1.4', 'm17.7 17.7 1.4 1.4', 'M2 12h2', 'M20 12h2', 'm4.9 19.1 1.4-1.4', 'm17.7 6.3 1.4-1.4'],
  info: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M12 11v5', 'M12 8h.01'],
  calendar: ['M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M4 10h16', 'M9 3v4', 'M15 3v4'],
  drop: ['M12 3.5c3 3.6 5.5 6.6 5.5 10a5.5 5.5 0 0 1-11 0c0-3.4 2.5-6.4 5.5-10z'],
  flame: ['M12 22c4 0 7-2.7 7-7 0-4-3-6.5-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4.3 3 7 7 7z'],
  podium: ['M4 20V12h5v8', 'M9 20V6h6v14', 'M15 20v-6h5v6', 'M3 20h18'],
  pipe: ['M2 12h20', 'M6 8v8', 'M18 8v8'],
  wifi: ['M5 12.55a11 11 0 0 1 14.08 0', 'M1.42 9a16 16 0 0 1 21.16 0', 'M8.53 16.11a6 6 0 0 1 6.95 0', 'M12 20h.01'],
  refresh: ['M21 12a9 9 0 1 1-2.64-6.36', 'M21 3v6h-6'],
  play: ['M8 5v14l11-7z'],
} as const;

export type IconName = keyof typeof ICONS;

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/** A decorative stroke icon. Give its button or row an accessibilityLabel instead. */
export function Icon({ name, size = 22, color = colors.ink, strokeWidth = 1.8 }: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {ICONS[name].map((d) => (
        <Path key={d} d={d} />
      ))}
    </Svg>
  );
}
