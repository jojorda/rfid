import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, Modal, Image } from 'react-native';
import NfcManager, { NfcEvents } from 'react-native-nfc-manager';
import { useNavigation } from '@react-navigation/native';

// Inisialisasi NFC
function NFCPage({ rfidListRef }) {
  const [rfidText, setRfidText] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const navigation = useNavigation();

  useEffect(() => {
    NfcManager.start();

    // Event listener untuk tag NFC
    NfcManager.setEventListener(NfcEvents.DiscoverTag, async tag => {
      const tagInfo = tag?.id || JSON.stringify(tag);
      setRfidText(tagInfo);
      setModalVisible(true);
      setTimeout(() => setModalVisible(false), 1500); // modal hilang otomatis setelah 1.5 detik
      NfcManager.unregisterTagEvent().catch(() => 0);
      // Add to list with timestamp
      if (rfidListRef && rfidListRef.current) {
        rfidListRef.current.unshift({ value: tagInfo, time: new Date().toLocaleString() });
      }
      // Call API with the detected tag
      try {
        const response = await fetch('http://146.190.93.211:8099/api/tree-detection/json-req', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ id_tag: tagInfo }),
        });
        const data = await response.json();
        if (response.ok) {
          Alert.alert('Success', 'Data sent to API successfully!');
        } else {
          Alert.alert('Error', data?.message || 'Failed to send data to API.');
        }
      } catch (error) {
        Alert.alert('Error', 'Network error: ' + error.message);
      }
    });

    return () => {
      NfcManager.setEventListener(NfcEvents.DiscoverTag, null);
      NfcManager.unregisterTagEvent().catch(() => 0);
    };
  }, [rfidListRef]);

  const scanNFC = async () => {
    try {
      await NfcManager.registerTagEvent();
    } catch (ex) {
      console.warn(ex);
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: 'flex-start', alignItems: 'center', paddingTop: 20,}}>
      {/* Modal sukses dengan gambar centang */}
      <Modal
        transparent
        visible={modalVisible}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'rgba(0,0,0,0.3)'
        }}>
          <View style={{
            backgroundColor: '#fff',
            borderRadius: 16,
            padding: 32,
            alignItems: 'center'
          }}>
            <Image
              source={{ uri: 'https://img.icons8.com/color/96/000000/ok--v2.png' }}
              style={{ width: 64, height: 64, marginBottom: 16 }}
            />
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#2D2A6E' }}>Tag Detected</Text>
            <Text style={{ marginTop: 20, fontWeight: 'bold', fontSize: 18, }}>NFC: {rfidText}</Text>
          </View>
        </View>
      </Modal>
      <Text style={{fontSize: 22,fontWeight: '600',marginBottom: 40,color: '#222',}}>Scan NFC Card</Text>
      {/* RFID Icon Placeholder */}
      {/* <View style={{
        width: 160,
        height: 160,
        borderRadius: 16,
        borderWidth: 4,
        borderColor: '#2D2A6E',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 2,    
      }}> */}
          {/* Garis kuning horizontal */}
          {/* <View style={{
            position: 'absolute',
            top: '50%',
            left: -30,
            width: 210,
            height: 4,
            backgroundColor: '#FFC700',
            borderRadius: 2,
          }} /> */}
        {/* </View> */}
        <Image
          source={require('../assets/rfid2.png')}
          style={{
            width: 160,
            height: 160,
            borderRadius: 16,
            marginBottom: 8,
            backgroundColor: '#fff',
          }}
        />
      {rfidText ? (
        <Text style={{ marginTop: 20, fontWeight: 'bold', fontSize: 18, }}>NFC: {rfidText}</Text>
      ) : null}
      <Text style={{
        fontSize: 16,
        fontWeight: '500',
        color: '#222',
        top: 28,
      }}>Proses scaning ...</Text>
      <Text style={{
        fontSize: 13,
        color: '#B0B0B0',
        textAlign: 'center',
        top:39
      }}>Take your device to ID card{"\n"}for scan data</Text>
      <TouchableOpacity style={{
        position: 'absolute',
        bottom: 40,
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
      }} title="Scan" onPress={scanNFC} >
        <Text style={{
          fontSize: 34,
          color: '#2D2A6E',
          fontWeight: 'bold',
          marginTop: -2,
        }}>+</Text>
        </TouchableOpacity>

    </View>
  );
}

export default NFCPage;
