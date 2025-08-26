import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  Modal,
  Image,
  TextInput,
  FlatList,
  StyleSheet,
  Platform,
  DeviceEventEmitter,
} from 'react-native';

// Try load Chainway C72 module at runtime to avoid crashing on iOS / missing dep
let C72 = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  C72 = require('react-native-rfid-chainway-c72');
  console.log('C72 module loaded successfully');
} catch (e) {
  console.log('C72 module not available:', e.message);
  C72 = null;
}

function Rfid({ rfidListRef }) {
  const [rfidText, setRfidText] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [rfidEntries, setRfidEntries] = useState([]);
  const [showInputModal, setShowInputModal] = useState(false);
  const [isInventoryOn, setIsInventoryOn] = useState(false);
  const [isUhfAvailable, setIsUhfAvailable] = useState(false);
  const [debugInfo, setDebugInfo] = useState('Loading...');
  const seenMapRef = useRef(new Map());
  // const navigation = useNavigation();

  useEffect(() => {
    console.log('Rfid component mounted, Platform:', Platform.OS, 'C72 available:', !!C72);
    setDebugInfo(`Platform: ${Platform.OS}, C72: ${!!C72}`);
    
    // Initialize UHF on Android when module available
    let subscriptions = [];
    if (Platform.OS === 'android' && C72) {
      setIsUhfAvailable(true);
      try {
        C72.init && C72.init();
        console.log('C72 initialized successfully');
      } catch (err) {
        console.warn('C72 init failed', err);
        setDebugInfo(`C72 init failed: ${err.message}`);
      }

      // Common possible event names used by community modules
      const eventNames = [
        'uhfTags',
        'uhfTag',
        'C72_TAG',
        'C72_READ',
        'onTag',
      ];

      const onTagReceived = tag => {
        console.log('Tag received:', tag);
        const value =
          tag?.epc || tag?.EPC || tag?.id || tag?.tid || tag?.TID ||
          (typeof tag === 'string' ? tag : JSON.stringify(tag));
        if (!value) return;

        setRfidText(value);
        setModalVisible(true);
        setTimeout(() => setModalVisible(false), 800);

        // Deduplicate and count
        setRfidEntries(prev => {
          const map = seenMapRef.current;
          const existing = map.get(value);
          if (existing) {
            const updated = prev.map(item =>
              item.value === value ? { ...item, count: (item.count || 1) + 1 } : item
            );
            return updated;
          }
          const newEntry = {
            id: Date.now().toString() + Math.random().toString().slice(2, 6),
            value,
            time: new Date().toLocaleString(),
            source: 'UHF',
            count: 1,
          };
          map.set(value, true);
          return [newEntry, ...prev];
        });

        // Optional: also push to external ref list
        if (rfidListRef && rfidListRef.current) {
          rfidListRef.current.unshift({ value, time: new Date().toLocaleString() });
        }
      };

      // Subscribe to all possible event names to maximize compatibility
      eventNames.forEach(name => {
        try {
          const sub = DeviceEventEmitter.addListener(name, onTagReceived);
          subscriptions.push(sub);
          console.log(`Subscribed to event: ${name}`);
        } catch (err) {
          console.log(`Failed to subscribe to ${name}:`, err.message);
        }
      });
    } else {
      console.log('C72 not available on this platform');
      setDebugInfo(`C72 not available on ${Platform.OS}`);
    }

    return () => {
      // Cleanup listeners and stop inventory
      try {
        subscriptions.forEach(s => s?.remove?.());
      } catch {}
      try {
        if (C72?.stopInventory) C72.stopInventory();
      } catch {}
      try {
        if (C72?.deInit) C72.deInit();
      } catch {}
      setIsInventoryOn(false);
    };
  }, [rfidListRef]);

  const addManualEntry = () => {
    if (manualInput.trim()) {
      const value = manualInput.trim();
      setRfidEntries(prev => {
        const map = seenMapRef.current;
        const existing = map.get(value);
        if (existing) {
          const updated = prev.map(item =>
            item.value === value ? { ...item, count: (item.count || 1) + 1 } : item
          );
          return updated;
        }
        const newEntry = {
          id: Date.now().toString() + Math.random().toString().slice(2, 6),
          value,
          time: new Date().toLocaleString(),
          source: 'Manual',
          count: 1,
        };
        map.set(value, true);
        return [newEntry, ...prev];
      });
      setManualInput('');
      setShowInputModal(false);
    }
  };

  const removeEntry = id => {
    setRfidEntries(prev => prev.filter(entry => entry.id !== id));
    // Note: keep seenMap to preserve de-dup within session; it resets when leaving screen
  };

  const clearEntries = () => {
    setRfidEntries([]);
    seenMapRef.current = new Map();
  };

  const sendBulkData = async () => {
    if (rfidEntries.length === 0) {
      Alert.alert('Error', 'No RFID entries to send');
      return;
    }

    try {
      const response = await fetch('http://146.190.93.211:8099/api/tree-detection/bulk-json-req', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          rfid_list: rfidEntries.map(entry => ({ id_tag: entry.value })),
        }),
      });
      const data = await response.json();
      if (response.ok) {
        Alert.alert('Success', 'Bulk data sent to API successfully!');
        clearEntries();
      } else {
        Alert.alert('Error', data?.message || 'Failed to send bulk data to API.');
      }
    } catch (error) {
      Alert.alert('Error', 'Network error: ' + error.message);
    }
  };

  const toggleInventory = async () => {
    if (!isUhfAvailable) {
      Alert.alert('UHF Unavailable', 'Chainway C72 module not found or not supported on this device.');
      return;
    }

    try {
      if (!isInventoryOn) {
        if (C72?.startInventory) {
          await C72.startInventory();
        } else if (C72?.start) {
          await C72.start();
        }
        setIsInventoryOn(true);
        console.log('Inventory started');
      } else {
        if (C72?.stopInventory) {
          await C72.stopInventory();
        } else if (C72?.stop) {
          await C72.stop();
        }
        setIsInventoryOn(false);
        console.log('Inventory stopped');
      }
    } catch (err) {
      console.warn('toggleInventory error', err);
      Alert.alert('Error', 'Failed to toggle inventory: ' + err.message);
    }
  };

  const renderRfidEntry = ({ item }) => (
    <View style={styles.entryItem}>
      <View style={styles.entryContent}>
        <Text style={styles.entryValue}>EPC: {item.value}</Text>
        <Text style={styles.entryMeta}>{item.time} · {item.source} · x{item.count || 1}</Text>
      </View>
      <TouchableOpacity style={styles.removeButton} onPress={() => removeEntry(item.id)}>
        <Text style={styles.removeButtonText}>×</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Debug info */}
      <Text style={styles.debugText}>{debugInfo}</Text>
      
      {/* Tag detected toast */}
      <Modal
        transparent
        visible={modalVisible}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Image
              source={{ uri: 'https://img.icons8.com/color/96/000000/ok--v2.png' }}
              style={styles.successIcon}
            />
            <Text style={styles.modalTitle}>Tag Detected</Text>
            <Text style={styles.modalText}>EPC: {rfidText}</Text>
          </View>
        </View>
      </Modal>

      {/* Manual input modal */}
      <Modal
        transparent
        visible={showInputModal}
        animationType="slide"
        onRequestClose={() => setShowInputModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.inputModalContent}>
            <Text style={styles.inputModalTitle}>Add Manual RFID Entry</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter EPC value"
              value={manualInput}
              onChangeText={setManualInput}
              autoFocus
            />
            <View style={styles.inputModalButtons}>
              <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={() => setShowInputModal(false)}>
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.button, styles.addButton]} onPress={addManualEntry}>
                <Text style={styles.buttonText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Text style={styles.title}>Scan RFID Card</Text>

      <Image 
        source={require('../assets/122.png')} 
        style={styles.rfidIcon}
      />

      {rfidText ? <Text style={styles.rfidText}>Last EPC: {rfidText}</Text> : null}

      <Text style={styles.scanningText}>
        {isUhfAvailable ? (isInventoryOn ? 'Inventory running...' : 'Ready to scan') : 'UHF not available'}
      </Text>
      <Text style={styles.instructionText}>
        Hold the device trigger to scan or press the button below to start/stop inventory
      </Text>

      {/* RFID Entries List */}
      <View style={styles.entriesContainer}>
        <View style={styles.entriesHeader}>
          <Text style={styles.entriesTitle}>RFID Entries ({rfidEntries.length})</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity style={styles.addManualButton} onPress={() => setShowInputModal(true)}>
              <Text style={styles.addManualButtonText}>+ Manual</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.addManualButton, { marginLeft: 8, backgroundColor: '#888' }]} onPress={clearEntries}>
              <Text style={styles.addManualButtonText}>Clear</Text>
            </TouchableOpacity>
          </View>
        </View>

        <FlatList
          data={rfidEntries}
          renderItem={renderRfidEntry}
          keyExtractor={item => item.id}
          style={styles.entriesList}
          showsVerticalScrollIndicator={false}
        />

        {rfidEntries.length > 0 && (
          <TouchableOpacity style={styles.sendBulkButton} onPress={sendBulkData}>
            <Text style={styles.sendBulkButtonText}>Send All Data</Text>
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity style={styles.scanButton} onPress={toggleInventory}>
        <Text style={styles.scanButtonText}>{isInventoryOn ? '■' : '▶'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: 20,
    backgroundColor: '#f5f5f5',
    minHeight: '100%',
  },
  debugText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 10,
    textAlign: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 40,
    color: '#222',
  },
  rfidIcon: {
    width: 160,
    height: 160,
    borderRadius: 16,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  rfidText: {
    marginTop: 20,
    fontWeight: 'bold',
    fontSize: 18,
    color: '#222',
  },
  scanningText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#222',
    top: 28,
  },
  instructionText: {
    fontSize: 13,
    color: '#B0B0B0',
    textAlign: 'center',
    top: 39,
    paddingHorizontal: 16,
  },
  scanButton: {
    position: 'absolute',
    bottom: 100,
    alignSelf: 'center',
    backgroundColor: '#FFC700',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  scanButtonText: {
    fontSize: 26,
    color: '#2D2A6E',
    fontWeight: 'bold',
    marginTop: -2,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
  },
  successIcon: {
    width: 64,
    height: 64,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2D2A6E',
  },
  modalText: {
    marginTop: 20,
    fontWeight: 'bold',
    fontSize: 18,
  },
  inputModalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '80%',
  },
  inputModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  inputModalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  button: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  cancelButton: {
    backgroundColor: '#ff4444',
  },
  addButton: {
    backgroundColor: '#4CAF50',
  },
  buttonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  entriesContainer: {
    marginTop: 100,
    position: 'absolute',
    bottom: 250,
    left: 20,
    right: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    maxHeight: 300,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  entriesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  entriesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  addManualButton: {
    backgroundColor: '#2D2A6E',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  addManualButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  entriesList: {
    maxHeight: 200,
  },
  entryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  entryContent: {
    flex: 1,
  },
  entryValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  entryMeta: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  removeButton: {
    backgroundColor: '#ff4444',
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  removeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  sendBulkButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  sendBulkButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default Rfid;
