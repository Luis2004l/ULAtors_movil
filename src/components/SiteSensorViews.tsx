import type { Sensor } from '@/api/sensors';
import { getSensorStatusColor } from '@/components/SiteStatusFilters';
import { getSensorStatusInfo, SENSOR_STATUS } from '@/constants/sensorStatus';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

/** Obtiene los datos necesarios para position label. */
function getPositionLabel(sensor: Sensor) {
  return sensor.position === 'ponton' ? 'Pontón' : 'Jaula';
}

/** Renderiza el componente SensorPositionDiagram. */
export function SensorPositionDiagram({
  position,
  sensors,
  onSensorPress,
}: {
  position: Sensor['position'];
  sensors: Sensor[];
  onSensorPress: (sensor: Sensor) => void;
}) {
  const [width, setWidth] = useState(0);
  const [nameWidths, setNameWidths] = useState<Record<number, number>>({});
  const isPontoon = position === 'ponton';
  const nodeHitSize = 44;
  const centerY = 140;
  const diagramHeight = 280;
  const radius = Math.min(86, Math.max(60, width / 2 - nodeHitSize / 2 - 8));
  const labelHeight = 22;
  const labelGap = 6;

  return (
    <View
      style={styles.diagram}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {width > 0 && (
        <>
          <View style={[styles.diagramOrbit, { left: (width - 170) / 2 }]} />
          {sensors.map((sensor, index) => {
            const angle = (2 * Math.PI * index) / sensors.length - Math.PI / 2;
            const sensorCenterX = width / 2 + Math.cos(angle) * radius;
            const sensorCenterY = centerY + Math.sin(angle) * radius;
            const x = sensorCenterX - nodeHitSize / 2;
            const y = sensorCenterY - nodeHitSize / 2;
            const name = sensor.sensor_name || `Sensor ${sensor.id}`;
            const labelWidth =
              nameWidths[sensor.id] ??
              Math.min(width - 8, Math.max(56, name.length * 6 + 14));
            const labelOffset = nodeHitSize / 2 + labelGap + labelHeight / 2;
            const isVertical = Math.abs(Math.sin(angle)) >= Math.abs(Math.cos(angle));
            const labelX = isVertical
              ? Math.max(4, Math.min(width - labelWidth - 4, sensorCenterX - labelWidth / 2))
              : Math.cos(angle) < 0
                ? 4
                : width - labelWidth - 4;
            const labelY = Math.max(
              4,
              Math.min(
                diagramHeight - labelHeight - 4,
                sensorCenterY +
                  (Math.sin(angle) > 0 ? labelOffset : -labelOffset) -
                  labelHeight / 2,
              ),
            );
            const statusColor = getSensorStatusColor(sensor);

            return (
              <Fragment key={sensor.id}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Ver información de ${sensor.sensor_name || `sensor ${sensor.id}`}`}
                  accessibilityHint="Abre los datos del sensor"
                  onPress={() => onSensorPress(sensor)}
                  style={({ pressed }) => [
                    styles.diagramSensorHit,
                    { left: x, top: y },
                    pressed && styles.diagramSensorPressed,
                  ]}
                >
                  <View
                    style={[
                      styles.diagramSensor,
                      { backgroundColor: statusColor },
                    ]}
                  />
                </Pressable>
                <View
                  pointerEvents="none"
                  style={[
                    styles.diagramSensorName,
                    { left: labelX, top: labelY, maxWidth: width - 8 },
                  ]}
                  onLayout={(event) => {
                    const measuredWidth = event.nativeEvent.layout.width;
                    setNameWidths((current) =>
                      Math.abs((current[sensor.id] ?? 0) - measuredWidth) < 1
                        ? current
                        : { ...current, [sensor.id]: measuredWidth },
                    );
                  }}
                >
                  <Text style={styles.diagramSensorNameText} numberOfLines={1}>
                    {name}
                  </Text>
                </View>
              </Fragment>
            );
          })}
          <View style={[styles.diagramImageHub, { left: (width - 118) / 2 }]}>
            <Image
              source={
                isPontoon
                  ? require('../../assets/images/pontoon-logo.png')
                  : require('../../assets/images/cage-logo.png')
              }
              style={styles.diagramLogo}
              resizeMode="contain"
              accessibilityLabel={
                isPontoon
                  ? 'Ilustración de un pontón de cultivo'
                  : 'Ilustración de una jaula de cultivo'
              }
            />
          </View>
        </>
      )}
    </View>
  );
}

<<<<<<< HEAD
/** Renderiza el componente SensorCard. */
export function SensorCard({ sensor }: { sensor: Sensor }) {
  const status = getSensorStatusInfo(sensor);

  return (
    <View style={styles.sensorCard}>
      <View style={styles.sensorHeading}>
        <View style={styles.sensorTitleGroup}>
          <Text style={styles.sensorName}>
            {sensor.sensor_name || `Sensor ${sensor.id}`}
          </Text>
          <Text style={styles.sensorId}>
            ID: {sensor.id}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: status[1] }]}>
          <View style={[styles.statusDot, { backgroundColor: status[2] }]} />
          <Text style={[styles.statusText, { color: status[2] }]}>
            {status[0]}
          </Text>
        </View>
      </View>
      <View style={styles.detailRow}>
        <Ionicons name="water-outline" size={17} color="#1672CE" />
        <Text style={styles.detailValue}>
          {getPositionLabel(sensor)} · {sensor.depth} m de profundidad
        </Text>
      </View>
    </View>
  );
}
=======

>>>>>>> prototipo

/** Renderiza el componente SensorInfoModal. */
export function SensorInfoModal({
  sensor,
  onClose,
}: {
  sensor: Sensor | null;
  onClose: () => void;
}) {
  const status = sensor ? getSensorStatusInfo(sensor) : SENSOR_STATUS.disconnected;

  return (
    <Modal
      visible={sensor !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.sensorModalOverlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar información del sensor"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        {sensor && (
          <View style={styles.sensorModalCard}>
            <View style={styles.sensorModalHeader}>
              <View style={styles.sensorTitleGroup}>
                <Text style={styles.sensorModalTitle}>
                  {sensor.sensor_name || `Sensor ${sensor.id}`}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                onPress={onClose}
                style={styles.sensorModalClose}
              >
                <Ionicons name="close" size={21} color="#69727C" />
              </Pressable>
            </View>

            <View style={[styles.statusBadge, { backgroundColor: status[1] }]}>
              <View style={[styles.statusDot, { backgroundColor: status[2] }]} />
              <Text style={[styles.statusText, { color: status[2] }]}>
                {status[0]}
              </Text>
            </View>

            <View style={styles.sensorInfoRows}>
              <View style={styles.sensorInfoRow}>
                <Text style={styles.sensorInfoLabel}>Nombre del sensor:</Text>
                <Text style={styles.sensorInfoValue}>
                  {sensor.sensor_name || `Sensor ${sensor.id}`}
                </Text>
              </View>
              <View style={styles.sensorInfoRow}>
                <Text style={styles.sensorInfoLabel}>Ubicación:</Text>
                <Text style={styles.sensorInfoValue}>
                  {getPositionLabel(sensor)}
                </Text>
              </View>
              <View style={styles.sensorInfoRow}>
                <Text style={styles.sensorInfoLabel}>Profundidad:</Text>
                <Text style={styles.sensorInfoValue}>{sensor.depth} m</Text>
              </View>
              <View style={styles.sensorInfoRow}>
                <Text style={styles.sensorInfoLabel}>Rango de oxígeno:</Text>
                <Text style={styles.sensorInfoValue}>
                  {sensor.oxygen_min} - {sensor.oxygen_max}
                </Text>
              </View>
              <View style={styles.sensorInfoRow}>
                <Text style={styles.sensorInfoLabel}>Transmisión:</Text>
                <Text style={styles.sensorInfoValue}>
                  {sensor.transmitting ? 'Activa' : 'Inactiva'}
                </Text>
              </View>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

/** Renderiza el componente SensorDetailCard. */
export function SensorDetailCard({ sensor }: { sensor: Sensor }) {
  const status = sensor ? getSensorStatusInfo(sensor) : SENSOR_STATUS.disconnected;

  return (
    <View style={styles.sensorDetailCard}>
      <View style={styles.sensorDetailHeader}>
        <Text style={styles.sensorDetailName}>
          {sensor.sensor_name || `Sensor ${sensor.id}`}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: status[1] }]}>
          <View style={[styles.statusDot, { backgroundColor: status[2] }]} />
          <Text style={[styles.statusTextCompact, { color: status[2] }]}>
            {status[0]}
          </Text>
        </View>
      </View>
      <View style={styles.sensorDetailRow}>
        <Text style={styles.sensorDetailLabel}>Ubicación</Text>
        <Text style={styles.sensorDetailValue}>{getPositionLabel(sensor)}</Text>
      </View>
      <View style={styles.sensorDetailRow}>
        <Text style={styles.sensorDetailLabel}>Profundidad</Text>
        <Text style={styles.sensorDetailValue}>{sensor.depth} m</Text>
      </View>
      <View style={styles.sensorDetailRow}>
        <Text style={styles.sensorDetailLabel}>Rango de oxígeno</Text>
        <Text style={styles.sensorDetailValue}>{sensor.oxygen_min} - {sensor.oxygen_max}</Text>
      </View>
      <View style={styles.sensorDetailRow}>
        <Text style={styles.sensorDetailLabel}>Transmisión</Text>
        <Text style={styles.sensorDetailValue}>{sensor.transmitting ? 'Activa' : 'Inactiva'}</Text>
      </View>
    </View>
  );
}

/** Renderiza el componente SensorGroupAccordion. */
export function SensorGroupAccordion({
  sensors,
}: {
  sensors: Sensor[];
}) {
  const [expanded, setExpanded] = useState(false);
  const accordionAnim = useMemo(() => new Animated.Value(0), []);

  useEffect(() => {
    Animated.timing(accordionAnim, {
      toValue: expanded ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [expanded, accordionAnim]);

  return (
    <View style={styles.sensorGroupAccordionContainer}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={expanded ? 'Ocultar sensores' : 'Mostrar sensores'}
        onPress={() => setExpanded(!expanded)}
        style={styles.sensorGroupAccordionHeader}
      >
        <View style={styles.sensorGroupAccordionHeaderRow}>
          <Text style={styles.sensorGroupAccordionTitle}>Ver todos los sensores</Text>
          <Text style={styles.sensorGroupAccordionCount}>
            {sensors.length}
          </Text>
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color="#1672CE"
        />
      </Pressable>
      <Animated.View
        style={[
          styles.sensorGroupAccordionBody,
          { opacity: accordionAnim },
        ]}
      >
        {expanded && (
          <>
            {sensors.map((sensor) => (
              <SensorDetailCard key={sensor.id} sensor={sensor} />
            ))}
          </>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  diagram: {
    height: 280,
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 18,
    backgroundColor: '#F5F9FD',
    marginBottom: 12,
  },
  diagramOrbit: {
    position: 'absolute',
    top: 55,
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 1,
    borderColor: '#C9DDED',
  },
  diagramSensorHit: {
    position: 'absolute',
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  diagramSensorPressed: { opacity: 0.82, transform: [{ scale: 0.9 }] },
  diagramSensor: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderRadius: 17,
    zIndex: 1,
    shadowColor: '#263442',
    shadowOpacity: 0.28,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  diagramSensorName: {
    position: 'absolute',
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DCE5ED',
    backgroundColor: '#FFFFFF',
    zIndex: 3,
  },
  diagramSensorNameText: {
    color: '#4B5560',
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  diagramImageHub: {
    position: 'absolute',
    top: 81,
    width: 118,
    height: 118,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 59,
    borderWidth: 1,
    borderColor: '#B9D7F5',
    backgroundColor: '#FFFFFF',
    zIndex: 1,
  },
  diagramLogo: { width: '100%', height: '100%' },
  sensorModalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(6, 23, 42, 0.55)',
  },
  sensorModalCard: {
    width: '100%',
    maxWidth: 420,
    padding: 20,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E1E6EC',
    elevation: 8,
  },
  sensorModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  sensorModalTitle: { color: '#34383D', fontSize: 19, fontWeight: '700' },
  sensorModalClose: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: '#F0F3F7',
    marginLeft: 10,
  },
  sensorInfoRows: { marginTop: 16 },
  sensorInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: '#E9EDF1',
    gap: 12,
  },
  sensorInfoLabel: { color: '#69727C', fontSize: 13 },
  sensorInfoValue: {
    flex: 1,
    color: '#34383D',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
  },
  sensorCard: {
    padding: 18,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E1E6EC',
    marginBottom: 12,
  },
  sensorHeading: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  sensorTitleGroup: { flex: 1 },
  sensorName: { color: '#34383D', fontSize: 17, fontWeight: '700' },
  sensorId: { color: '#69727C', fontSize: 13, marginTop: 4 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 7,
    gap: 6,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 11, fontWeight: '600' },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 18,
    backgroundColor: '#F0F3F7',
    marginTop: 8,
  },
  detailValue: { color: '#171B20', fontSize: 16, fontWeight: '600', marginLeft: 8 },
  sensorDetailCard: { borderWidth: 1, borderColor: '#E1E6EC', borderRadius: 12, backgroundColor: '#FFFFFF', padding: 12, marginBottom: 8 },
  sensorDetailHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sensorDetailName: { color: '#34383D', fontSize: 15, fontWeight: '700', flex: 1 },
  sensorDetailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  sensorDetailLabel: { color: '#69727C', fontSize: 13 },
  sensorDetailValue: { color: '#171B20', fontSize: 13, fontWeight: '600' },
  statusTextCompact: { fontSize: 10, fontWeight: '600' },
  sensorAccordionContainer: { borderWidth: 1, borderColor: '#E1E6EC', borderRadius: 12, backgroundColor: '#FFFFFF', marginBottom: 8, overflow: 'hidden' },
  sensorAccordionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, backgroundColor: '#F5F9FD' },
  sensorAccordionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  sensorAccordionTitle: { color: '#34383D', fontSize: 15, fontWeight: '700' },
  sensorAccordionBody: { padding: 12 },
  sensorInfoRowCompact: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: '#F0F3F7' },
  sensorInfoLabelCompact: { color: '#69727C', fontSize: 13 },
  sensorInfoValueCompact: { color: '#171B20', fontSize: 13, fontWeight: '600' },
  sensorGroupAccordionContainer: { borderWidth: 1, borderColor: '#E1E6EC', borderRadius: 12, backgroundColor: '#FFFFFF', marginBottom: 12, overflow: 'hidden' },
  sensorGroupAccordionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, backgroundColor: '#F5F9FD' },
  sensorGroupAccordionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  sensorGroupAccordionTitle: { color: '#34383D', fontSize: 16, fontWeight: '700' },
  sensorGroupAccordionCount: { color: '#69727C', fontSize: 13 },
  sensorGroupAccordionBody: { padding: 8 },
});
