import { useAuth } from '@/context/AuthContext';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

/** Renderiza el componente SignOutMenu. */
export default function SignOutMenu() {
  const { signOut } = useAuth();
  const [visible, setVisible] = useState(false);

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setVisible(false)}
            accessibilityLabel="Cerrar menú"
          />
          <View style={styles.menuPopup}>
            <Text style={styles.menuTitle}>Menú</Text>
            <Pressable
              onPress={() => {
                setVisible(false);
                void signOut();
              }}
              style={styles.menuItem}
              accessibilityRole="button"
            >
              <Text style={styles.menuItemText}>Cerrar sesión</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Pressable
        onPress={() => setVisible(true)}
        style={styles.menuButton}
        accessibilityRole="button"
        accessibilityLabel="Abrir menú"
      >
        <Text style={styles.menuIcon}>☰</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  menuButton: {
    marginLeft: 'auto',
    borderWidth: 1.5,
    borderColor: '#1672CE',
    borderRadius: 16,
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  menuIcon: { color: '#1672CE', fontSize: 23, fontWeight: '700' },
  modalOverlay: { flex: 1 },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(32, 43, 54, 0.28)',
  },
  menuPopup: {
    position: 'absolute',
    top: 58,
    right: 22,
    width: 220,
    borderRadius: 20,
    padding: 18,
    backgroundColor: '#FFFFFF',
    shadowColor: '#202B36',
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  menuTitle: {
    color: '#34383D',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 10,
  },
  menuItem: {
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 12,
    backgroundColor: '#F4F7FA',
  },
  menuItemText: { color: '#1672CE', fontSize: 14, fontWeight: '700' },
});
