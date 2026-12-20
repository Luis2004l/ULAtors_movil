import type { Site } from '@/api/sites';
import styles from '@/components/centerScreenStyles';
import { getSiteMarkerColor } from '@/components/SiteStatusFilters';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native';
import { Marker } from 'react-native-maps';

export const LONG_PRESS_DURATION_MS = 600;
export const MARKER_HITBOX_SIZE = 64;
export const MARKER_ANCHOR_OFFSET = MARKER_HITBOX_SIZE / 2;
const HAPTIC_START_DELAY_MS = 150;
const HAPTIC_INTERVAL_MS = 400;

export interface MarkerDisplayPosition {
  left: number;
  top: number;
  hittable: boolean;
}

interface CenterMapMarkerProps {
  site: Site;
  selected: boolean;
  holding: boolean;
  onPress?: () => void;
}

interface MarkerHitTargetProps {
  site: Site;
  style: StyleProp<ViewStyle>;
  onPress: () => void;
  onHoldStart: () => void;
  onHoldCancel: () => void;
  onLongPress: () => void;
}

/** Ejecuta la lógica de marker hit target. */
export function MarkerHitTarget({
  site,
  style,
  onPress,
  onHoldStart,
  onHoldCancel,
  onLongPress,
}: MarkerHitTargetProps) {
  const longPressTriggered = useRef(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hapticStartTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hapticStopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hapticInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const hapticsAvailable = useRef(true);

  /** Ejecuta la lógica de stop hold haptics. */
  const stopHoldHaptics = () => {
    if (hapticStartTimer.current) clearTimeout(hapticStartTimer.current);
    if (hapticStopTimer.current) clearTimeout(hapticStopTimer.current);
    if (hapticInterval.current) clearInterval(hapticInterval.current);
    hapticStartTimer.current = null;
    hapticStopTimer.current = null;
    hapticInterval.current = null;
  };

  /** Ejecuta la lógica de trigger haptic pulse. */
  const triggerHapticPulse = () => {
    if (!hapticsAvailable.current) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
      (caughtError: unknown) => {
        hapticsAvailable.current = false;
        console.warn('No se pudo ejecutar la respuesta háptica del mapa.', caughtError);
      },
    );
  };

  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
      stopHoldHaptics();
    },
    [],
  );

  /** Gestiona el evento asociado a press. */
  const handlePress = () => {
    if (longPressTriggered.current) {
      longPressTriggered.current = false;
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = null;
      return;
    }
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Mantén presionado ${LONG_PRESS_DURATION_MS / 1000} segundos para ver los sensores de ${site.name}`}
      delayLongPress={LONG_PRESS_DURATION_MS}
      onPress={handlePress}
      onLongPress={() => {
        longPressTriggered.current = true;
        onLongPress();
        hapticStopTimer.current = setTimeout(stopHoldHaptics, 550);
      }}
      onPressIn={() => {
        if (resetTimer.current) clearTimeout(resetTimer.current);
        resetTimer.current = null;
        longPressTriggered.current = false;
        onHoldStart();
        stopHoldHaptics();
        hapticStartTimer.current = setTimeout(() => {
          triggerHapticPulse();
          hapticInterval.current = setInterval(
            triggerHapticPulse,
            HAPTIC_INTERVAL_MS,
          );
          hapticStartTimer.current = null;
        }, HAPTIC_START_DELAY_MS);
      }}
      onPressOut={() => {
        stopHoldHaptics();
        if (longPressTriggered.current) {
          resetTimer.current = setTimeout(() => {
            longPressTriggered.current = false;
            resetTimer.current = null;
          }, 750);
        } else {
          onHoldCancel();
        }
      }}
      style={style}
    />
  );
}

/** Renderiza el componente CenterMapMarker. */
export function CenterMapMarker({
  site,
  selected,
  holding,
  onPress,
}: CenterMapMarkerProps) {
  const [diameter] = useState(() => new Animated.Value(30));
  const borderRadius = diameter.interpolate({
    inputRange: [30, 38, 58],
    outputRange: [15, 19, 29],
    extrapolate: 'clamp',
  });
  const coreSize = diameter.interpolate({
    inputRange: [30, 38, 58],
    outputRange: [8, 11, 15],
    extrapolate: 'clamp',
  });
  const coreRadius = diameter.interpolate({
    inputRange: [30, 38, 58],
    outputRange: [4, 5.5, 7.5],
    extrapolate: 'clamp',
  });
  const markerColor = getSiteMarkerColor(site);
  const [tracksViewChanges, setTracksViewChanges] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      setTracksViewChanges(false);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const animation = holding
      ? Animated.timing(diameter, {
          toValue: 58,
          duration: LONG_PRESS_DURATION_MS,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        })
      : Animated.spring(diameter, {
          toValue: selected ? 38 : 30,
          damping: 12,
          stiffness: 220,
          useNativeDriver: false,
        });
    animation.start();
    return () => animation.stop();
  }, [diameter, holding, selected]);

  return (
    <Marker
      coordinate={{ latitude: site.latitude, longitude: site.longitude }}
      tracksViewChanges={tracksViewChanges}
      anchor={{ x: 0.5, y: MARKER_ANCHOR_OFFSET / MARKER_HITBOX_SIZE }}
      onPress={onPress}
    >
      <View style={styles.mapMarkerContent}>
        <Animated.View
          style={[
            styles.markerDot,
            { width: diameter, height: diameter, borderRadius, borderColor: markerColor },
            selected && styles.markerDotSelected,
          ]}
        >
          <Animated.View
            style={[
              styles.markerCore,
              {
                width: coreSize,
                height: coreSize,
                borderRadius: coreRadius,
                backgroundColor: markerColor,
              },
            ]}
          />
        </Animated.View>
      </View>
    </Marker>
  );
}
