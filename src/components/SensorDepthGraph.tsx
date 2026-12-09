import type { SiteSensor } from '@/api/sites';
import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const VIEW_HEIGHT = 280;
const AXIS_TOP = 39;
const AXIS_BOTTOM = 31;

// Propiedades necesarias para dibujar un tipo de estructura y seleccionar sensores.
interface SensorDepthGraphProps {
  title: string;
  position: SiteSensor['position'];
  sensors: SiteSensor[];
  depthScale: number;
  selectedSensorId: number | null;
  onSelectSensor: (sensor: SiteSensor) => void;
  emptyMessage: string;
}

// Separa horizontalmente sensores que comparten profundidad para evitar solapamientos.
function getSensorColumns(sensors: SiteSensor[]) {
  const depths = new Map<number, SiteSensor[]>();
  sensors.forEach((sensor) => {
    const sameDepth = depths.get(sensor.depth) ?? [];
    sameDepth.push(sensor);
    depths.set(sensor.depth, sameDepth);
  });

  const columns = new Map<number, number>();
  depths.forEach((sameDepth) => {
    const start = sameDepth.length === 2 ? 38 : 29;
    const end = sameDepth.length === 2 ? 72 : 83;
    sameDepth.forEach((sensor, index) => {
      columns.set(
        sensor.id,
        sameDepth.length === 1
          ? 56
          : start + (index / (sameDepth.length - 1)) * (end - start),
      );
    });
  });
  return columns;
}

// Convierte la profundidad en una posición vertical alineada con el eje del gráfico.
function getDepthPosition(depth: number, scale: number) {
  const boundedDepth = Math.min(Math.max(depth, 0), scale);
  const axisHeight = VIEW_HEIGHT - AXIS_TOP - AXIS_BOTTOM;
  return ((AXIS_TOP + (boundedDepth / scale) * axisHeight) / VIEW_HEIGHT) * 100;
}

// Quita del nombre un sufijo de profundidad que ya aparece en el eje.
function getSensorName(sensor: SiteSensor) {
  const name = sensor.sensor_name.trim();
  const suffix = [`${sensor.depth}m`, `${sensor.depth} m`].find((item) =>
    name.toLowerCase().endsWith(` ${item.toLowerCase()}`),
  );
  if (!suffix) return name;

  return (
    name
      .slice(0, -(suffix.length + 1))
      .trim()
      .replace(/[·,:-]\s*$/, '')
      .trim() || name
  );
}

// Asigna el color visual correspondiente al estado del sensor.
function getStatusColor(status: SiteSensor['status']) {
  if (status === 'ok') return '#12A879';
  if (status === 'out_of_range') return '#E58B18';
  return '#E44F58';
}

export default function SensorDepthGraph({
  title,
  position,
  sensors,
  depthScale,
  selectedSensorId,
  onSelectSensor,
  emptyMessage,
}: SensorDepthGraphProps) {
  // Prepara posiciones y marcas del eje antes de renderizar los sensores.
  const columns = getSensorColumns(sensors);
  const depthTicks = Array.from(
    { length: depthScale / 5 + 1 },
    (_, index) => index * 5,
  );

  return (
    <View style={styles.section}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.graph}>
        {/* Fondo del agua y marcas del eje de profundidad. */}
        <View pointerEvents="none" style={styles.waterLight} />
        <View pointerEvents="none" style={styles.waterDeep} />
        <View style={styles.waterSurface} />
        <View style={styles.surfaceGlint} />
        <View style={styles.depthMarkings}>
          {depthTicks.map((depth) => (
            <View
              key={depth}
              style={[styles.depthRow, { top: `${(depth / depthScale) * 100}%` }]}
            >
              <Text style={styles.depthLabel}>{depth} m</Text>
              <View style={styles.depthDash} />
            </View>
          ))}
        </View>
        {position === 'jaula' ? (
          /* La jaula se representa como una red suspendida. */
          <>
            <View style={styles.netPen}>
              <View style={styles.meshVerticalLeft} />
              <View style={styles.meshVerticalRight} />
              <View style={styles.meshHorizontalTop} />
              <View style={styles.meshHorizontalBottom} />
            </View>
            <View style={styles.netPenFrame}>
              <View style={styles.netPenFloat} />
            </View>
          </>
        ) : (
          /* El pontón se representa con cubierta y flotadores. */
          <View style={styles.pontoon}>
            <View style={styles.pontoonDeck} />
            <View style={styles.pontoonFloatLeft} />
            <View style={styles.pontoonFloatRight} />
          </View>
        )}
        {sensors.map((sensor) => {
          const depthPosition = getDepthPosition(sensor.depth, depthScale);
          const sensorLeft = columns.get(sensor.id) ?? 56;
          const cableHeight = Math.max(
            0,
            (depthPosition / 100) * VIEW_HEIGHT - 45,
          );
          const isSelected = selectedSensorId === sensor.id;
          const sensorName = getSensorName(sensor);

          return (
            <Fragment key={sensor.id}>
              <View
                style={[
                  styles.cable,
                  { left: `${sensorLeft}%`, height: cableHeight },
                ]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Seleccionar sensor ${sensorName}`}
                accessibilityState={{ selected: isSelected }}
                onPress={() => onSelectSensor(sensor)}
                style={[
                  styles.sensor,
                  isSelected && styles.sensorSelected,
                  {
                    left: `${sensorLeft}%`,
                    top: `${depthPosition - 2.3}%`,
                    backgroundColor: getStatusColor(sensor.status),
                  },
                ]}
              >
                <View style={styles.sensorHighlight} />
              </Pressable>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={[
                  styles.sensorLabel,
                  { left: `${sensorLeft}%`, top: `${depthPosition + 4}%` },
                ]}
              >
                {sensorName}
              </Text>
            </Fragment>
          );
        })}
        {/* Fondo marino compartido por ambas vistas. */}
        {sensors.length === 0 && (
          <Text style={styles.emptyMessage}>{emptyMessage}</Text>
        )}
        <View style={styles.seabed}>
          <View style={styles.seabedSilt} />
          <View style={styles.seabedStoneLeft} />
          <View style={styles.seabedStoneMiddle} />
          <View style={styles.seabedStoneRight} />
        </View>
      </View>
    </View>
  );
}

// Estilos del fondo marino, estructuras, eje, cables y marcadores del gráfico.
const styles = StyleSheet.create({
  section: { marginBottom: 18 },
  title: { color: '#102D46', fontSize: 20, fontWeight: '800', marginBottom: 10 },
  graph: { height: VIEW_HEIGHT, overflow: 'hidden', borderRadius: 20, backgroundColor: '#176E88', borderColor: '#2C8DA0', borderWidth: 1, position: 'relative' },
  waterLight: { position: 'absolute', top: 0, left: 0, right: 0, height: '55%', backgroundColor: 'rgba(111, 201, 202, 0.14)' },
  waterDeep: { position: 'absolute', top: '42%', left: 0, right: 0, bottom: 22, backgroundColor: 'rgba(4, 43, 68, 0.28)' },
  waterSurface: { position: 'absolute', left: 0, right: 0, top: 36, height: 2, backgroundColor: 'rgba(223, 250, 241, 0.86)', zIndex: 2 },
  surfaceGlint: { position: 'absolute', left: 14, top: 31, width: '28%', height: 1, backgroundColor: 'rgba(255, 255, 255, 0.52)', zIndex: 2 },
  depthMarkings: { position: 'absolute', left: 9, right: 9, top: AXIS_TOP, bottom: AXIS_BOTTOM },
  depthRow: { position: 'absolute', left: 0, right: 0, height: 18, flexDirection: 'row', alignItems: 'center', transform: [{ translateY: -9 }] },
  depthLabel: { color: '#E8F4EB', fontSize: 13, fontWeight: '800', width: 36, textShadowColor: 'rgba(3, 31, 48, 0.8)', textShadowRadius: 3 },
  depthDash: { flex: 1, borderTopWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(225, 246, 235, 0.32)' },
  netPen: { position: 'absolute', left: '36%', right: '36%', top: 45, bottom: 32, borderLeftWidth: 2, borderRightWidth: 2, borderBottomWidth: 2, borderColor: 'rgba(220, 238, 210, 0.7)', borderStyle: 'dashed', borderBottomLeftRadius: 18, borderBottomRightRadius: 18, backgroundColor: 'rgba(10, 78, 99, 0.12)' },
  meshVerticalLeft: { position: 'absolute', top: 0, bottom: 0, left: '33%', borderLeftWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(220, 238, 210, 0.35)' },
  meshVerticalRight: { position: 'absolute', top: 0, bottom: 0, right: '33%', borderRightWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(220, 238, 210, 0.35)' },
  meshHorizontalTop: { position: 'absolute', top: '33%', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(220, 238, 210, 0.35)' },
  meshHorizontalBottom: { position: 'absolute', top: '66%', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(220, 238, 210, 0.35)' },
  netPenFrame: { position: 'absolute', top: 30, left: '34%', right: '34%', height: 17, borderRadius: 10, borderWidth: 3, borderColor: '#E0E7CC', backgroundColor: '#4C9A9B', zIndex: 2 },
  netPenFloat: { position: 'absolute', left: '35%', right: '35%', top: 3, height: 5, borderRadius: 4, backgroundColor: '#F0EAD3' },
  pontoon: { position: 'absolute', top: 29, left: '34%', right: '34%', height: 24, zIndex: 2 },
  pontoonDeck: { position: 'absolute', top: 0, left: 0, right: 0, height: 8, borderRadius: 4, backgroundColor: '#E6E3D0', borderColor: '#A9B7A8', borderWidth: 1 },
  pontoonFloatLeft: { position: 'absolute', left: '12%', top: 8, width: '28%', height: 13, borderBottomLeftRadius: 9, borderBottomRightRadius: 9, backgroundColor: '#D5DCCB', borderColor: '#AAB9AC', borderWidth: 1 },
  pontoonFloatRight: { position: 'absolute', right: '12%', top: 8, width: '28%', height: 13, borderBottomLeftRadius: 9, borderBottomRightRadius: 9, backgroundColor: '#D5DCCB', borderColor: '#AAB9AC', borderWidth: 1 },
  cable: { position: 'absolute', top: 45, width: 2, backgroundColor: '#D5E4D6', zIndex: 1 },
  sensor: { position: 'absolute', marginLeft: -15, width: 30, height: 16, borderRadius: 8, borderWidth: 2, borderColor: '#F4F3E7', alignItems: 'flex-start', justifyContent: 'center', paddingLeft: 4, zIndex: 3, shadowColor: '#021E32', shadowOpacity: 0.42, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 5 },
  sensorSelected: { borderColor: '#F6D778', borderWidth: 3, transform: [{ scale: 1.15 }] },
  sensorHighlight: { width: 7, height: 3, borderRadius: 2, backgroundColor: 'rgba(255, 255, 255, 0.75)' },
  sensorLabel: { position: 'absolute', width: 110, marginLeft: -55, color: '#F4F8EA', fontSize: 12, fontWeight: '800', textAlign: 'center', textShadowColor: 'rgba(2, 28, 43, 0.9)', textShadowRadius: 4, backgroundColor: 'rgba(4, 39, 57, 0.72)', borderRadius: 5, paddingHorizontal: 4, zIndex: 5 },
  emptyMessage: { position: 'absolute', top: '57%', alignSelf: 'center', color: '#E3F1EB', fontSize: 14, fontWeight: '600', textAlign: 'center', paddingHorizontal: 48 },
  seabed: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 24, backgroundColor: '#887C60', zIndex: 4 },
  seabedSilt: { position: 'absolute', left: 0, right: 0, top: 0, height: 7, backgroundColor: '#C5B68F' },
  seabedStoneLeft: { position: 'absolute', left: '22%', top: 5, width: 20, height: 10, borderRadius: 10, backgroundColor: '#A59A78' },
  seabedStoneMiddle: { position: 'absolute', left: '66%', top: 3, width: 26, height: 12, borderRadius: 12, backgroundColor: '#B2A481' },
  seabedStoneRight: { position: 'absolute', right: '12%', top: 10, width: 14, height: 8, borderRadius: 8, backgroundColor: '#998D6F' },
});
