import CenterMapSection from '@/components/CenterMapSection';
import styles from '@/components/centerScreenStyles';
import { ErrorBanner } from '@/components/ErrorBanner';
import SignOutMenu from '@/components/SignOutMenu';
import { SiteStatusFilters } from '@/components/SiteStatusFilters';
import useCenterDashboard from '@/hooks/useCenterDashboard';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import MapView from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

/** Renderiza el componente CenterScreen. */
export default function CenterScreen() {
  const mapRef = useRef<MapView | null>(null);
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const scrollOffsetY = useRef(0);
  const pendingSiteScroll = useRef(false);
  const [screenSize, setScreenSize] = useState({ width: 0, height: 0 });
  // El hook reúne los datos del centro, la selección y la lógica de los filtros.
  const {
    sites,
    site,
    statusFilter,
    loading,
    error,
    mapSites,
    visibleMapSites,
    invalidCoordinateCount,
    initialRegion,
    selectSiteFromList,
    handleMapMarkerPress,
    handleMapRegionChangeComplete,
    toggleStatusFilter,
    clearSiteSelection,
    showAllSites,
  } = useCenterDashboard(mapRef);
  /** Selecciona site and scroll y actualiza la vista. */
  const selectSiteAndScroll = (selectSite: () => void) => {
    pendingSiteScroll.current = true;
    selectSite();
  };
  /** Selecciona site from map y actualiza la vista. */
  const selectSiteFromMap = (selectSite: () => void) => {
    pendingSiteScroll.current = false;
    selectSite();
  };
  const [searchQuery, setSearchQuery] = useState('');
  const siteFilterOptions = [
    { id: 'all', label: 'Todos', selected: site === null, onPress: showAllSites },
    ...sites.map((item) => ({
      id: String(item.id),
      label: item.name,
      selected: site?.id === item.id,
      onPress: () => selectSiteAndScroll(() => selectSiteFromList(item.id)),
    })),
  ];
  const filteredSiteOptions = siteFilterOptions.filter((option) =>
    option.label.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View
        style={styles.screenFrame}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setScreenSize({ width, height });
        }}
      >
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.content}
        onScroll={(event) => {
          scrollOffsetY.current = event.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
      >
        <View style={styles.titleRow}>
          <Text style={styles.title}>Centros</Text>
          
          <SignOutMenu />
        </View>

        <ErrorBanner message={error} />

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#69727C" />
          <TextInput
            placeholder="Buscar centros"
            placeholderTextColor="#9AA5B1"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
              onPress={() => setSearchQuery('')}
              style={styles.searchClearButton}
            >
              <Text style={styles.searchClearText}>×</Text>
            </Pressable>
          )}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.siteFilters}
        >
          {filteredSiteOptions.map((option) => (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected: option.selected }}
              style={[styles.filter, option.selected && styles.filterActive]}
              onPress={option.onPress}
            >
              <Text
                style={[
                  styles.filterText,
                  option.selected && styles.filterTextActive,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <SiteStatusFilters
          sites={mapSites}
          selected={statusFilter}
          onSelect={toggleStatusFilter}
        />
        <CenterMapSection
          mapRef={mapRef}
          scrollOffsetY={scrollOffsetY}
          screenSize={screenSize}
          sites={sites}
          site={site}
          statusFilter={statusFilter}
          loading={loading}
          visibleMapSites={visibleMapSites}
          invalidCoordinateCount={invalidCoordinateCount}
          initialRegion={initialRegion}
          onMapMarkerPress={(siteId) =>
            selectSiteFromMap(() => handleMapMarkerPress(siteId))
          }
          onMapRegionChangeComplete={handleMapRegionChangeComplete}
          onClearSiteSelection={clearSiteSelection}
        />

        {loading ? (
          <ActivityIndicator size="large" color="#1672CE" style={styles.loader} />
        ) : site ? (
          <>
            {/* Resumen del centro. */}
            <View
              style={styles.siteHeader}
              onLayout={(event) => {
                if (!pendingSiteScroll.current) return;
                pendingSiteScroll.current = false;
                const y = Math.max(0, event.nativeEvent.layout.y - 12);
                requestAnimationFrame(() =>
                  scrollViewRef.current?.scrollTo({ y, animated: true }),
                );
              }}
            >
              <View style={styles.siteTitleGroup}>
                <Text style={styles.siteName}>{site.name}</Text>
                <Text style={styles.siteArea}>{site.area}</Text>
              </View>
            </View>

            <View style={styles.actionButtons}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ver sensores del centro ${site.name}`}
                style={styles.actionButtonOutline}
                onPress={() =>
                  router.push({
                    pathname: '/site/[id]',
                    params: { id: String(site.id) },
                  })
                }
              >
                <Text style={styles.actionButtonTextOutline}>Ver sensores</Text>
              </Pressable>

              {/* Abre el formulario de registro asociado al centro seleccionado. */}
              <Pressable
                accessibilityRole="button"
                style={styles.actionButtonSolid}
                onPress={() =>
                  router.push({
                    pathname: '/sensor/new_sensor',
                    params: { siteId: String(site.id), siteName: site.name },
                  })
                }
              >
                <Text style={styles.actionButtonTextSolid}>Registrar nuevo sensor</Text>
              </Pressable>
            </View>
          </>
        ) : null}
      </ScrollView>
      </View>
    </SafeAreaView>
  );
}
