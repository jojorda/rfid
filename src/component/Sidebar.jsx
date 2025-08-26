import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const Sidebar = ({ onClose }) => {
  const navigation = useNavigation();
  return (
    <View style={styles.sidebar}>
      <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
        <Text style={{ fontSize: 22, color: '#2D2A6E' }}>×</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuItem} onPress={() => { navigation.navigate('NFC'); onClose && onClose(); }}>
        <Image source={require('../assets/rfid1.png')} style={styles.icon} />
        <Text style={styles.menuText}>NFC</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuItem} onPress={() => { navigation.navigate('RFID'); onClose && onClose(); }}>
        <Image source={require('../assets/rfid2.png')} style={styles.icon} />
        <Text style={styles.menuText}>RFID</Text>
      </TouchableOpacity>
      {/* Tambahkan menu lain jika perlu */}
    </View>
  );
};

const styles = StyleSheet.create({
  sidebar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 240,
    backgroundColor: '#fff',
    paddingTop: 48,
    paddingHorizontal: 16,
    elevation: 8,
    zIndex: 100,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  closeBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: '#eee',
  },
  menuText: {
    fontSize: 18,
    color: '#2D2A6E',
    marginLeft: 16,
    fontWeight: 'bold',
  },
  icon: {
    width: 28,
    height: 28,
    resizeMode: 'contain',
  },
});

export default Sidebar;
