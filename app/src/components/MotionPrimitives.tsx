import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

interface FadeSlideInProps {
  children: React.ReactNode;
  enabled?: boolean;
  delay?: number;
  distance?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Smooth entrance animation (opacity + gentle upward glide) for chat messages and cards.
 */
export const FadeSlideIn: React.FC<FadeSlideInProps> = ({
  children,
  enabled = true,
  delay = 0,
  distance = 10,
  duration = 240,
  style,
}) => {
  const opacity = useRef(new Animated.Value(enabled ? 0 : 1)).current;
  const translateY = useRef(new Animated.Value(enabled ? distance : 0)).current;

  useEffect(() => {
    if (!enabled) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delay, distance, duration, enabled, opacity, translateY]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
};

interface SpringPressableProps extends Omit<PressableProps, 'style'> {
  children: React.ReactNode;
  enabled?: boolean;
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
}

/**
 * Tactile micro-interaction wrapper with gentle spring press feedback.
 */
export const SpringPressable: React.FC<SpringPressableProps> = ({
  children,
  enabled = true,
  scaleTo = 0.96,
  style,
  containerStyle,
  onPressIn,
  onPressOut,
  ...rest
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (val: number) => {
    if (!enabled) return;
    Animated.spring(scale, {
      toValue: val,
      useNativeDriver: true,
      speed: 28,
      bounciness: 6,
    }).start();
  };

  return (
    <Pressable
      {...rest}
      style={containerStyle}
      onPressIn={(e) => {
        animateTo(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        animateTo(1);
        onPressOut?.(e);
      }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

interface BreathingGlowProps {
  children: React.ReactNode;
  color: string;
  enabled?: boolean;
  size?: number;
}

/**
 * Soft ambient breathing aura for hero brand emblem or active generation state.
 */
export const BreathingGlow: React.FC<BreathingGlowProps> = ({
  children,
  color,
  enabled = true,
  size = 84,
}) => {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!enabled) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [enabled, pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.12] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.14, 0.34] });

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity: enabled ? opacity : 0.14,
          transform: [{ scale: enabled ? scale : 1 }],
        }}
      />
      {children}
    </Animated.View>
  );
};
