import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

interface Props {
  size?: number;
  color?: string;
  badge?: boolean;
  badgeBg?: string;
  spinning?: boolean;
}

/**
 * Original OpenClaude geometric starburst emblem (Cyan-inverted aesthetic).
 */
export const OpenClaudeLogo: React.FC<Props> = ({
  size = 44,
  color = '#0891B2',
  badge = false,
  badgeBg = '#0F2933',
  spinning = false,
}) => {
  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!spinning) {
      spinAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [spinning, spinAnim]);

  const rotate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const rays = Array.from({ length: 10 }, (_, idx) => {
    const angle = (idx * 36 * Math.PI) / 180;
    const inner = idx % 2 === 0 ? 11 : 13;
    const outer = idx % 2 === 0 ? 41 : 35;
    const x1 = 50 + Math.cos(angle) * inner;
    const y1 = 50 + Math.sin(angle) * inner;
    const x2 = 50 + Math.cos(angle) * outer;
    const y2 = 50 + Math.sin(angle) * outer;
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  });

  const svgNode = (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="OpenClaude">
      {badge && <Rect x={4} y={4} width={92} height={92} rx={24} fill={badgeBg} />}
      {rays.map((d, i) => (
        <Path
          key={i}
          d={d}
          stroke={color}
          strokeWidth={i % 2 === 0 ? 7.2 : 5.4}
          strokeLinecap="round"
        />
      ))}
      <Circle cx={50} cy={50} r={6.5} fill={color} />
    </Svg>
  );

  if (!spinning) return svgNode;

  return (
    <Animated.View style={{ width: size, height: size, transform: [{ rotate }] }}>
      {svgNode}
    </Animated.View>
  );
};
