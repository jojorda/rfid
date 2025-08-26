import React from 'react';
import { View, Text, FlatList, TouchableOpacity } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';

function RFIDList() {
  const route = useRoute();
  const navigation = useNavigation();
  const rfidList = route.params?.rfidList || [];

  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text style={{ fontSize: 22, fontWeight: 'bold', marginBottom: 20 }}>RFID List</Text>
      <FlatList
        data={rfidList}
        keyExtractor={(_, idx) => idx.toString()}
        renderItem={({ item }) => (
          <View style={{ padding: 12, borderBottomWidth: 1, borderColor: '#eee' }}>
            <Text style={{ fontSize: 16 }}>RFID: {item.value}</Text>
            <Text style={{ fontSize: 12, color: '#888' }}>Time: {item.time}</Text>
          </View>
        )}
        ListEmptyComponent={<Text>No RFID scanned yet.</Text>}
      />
    </View>
  );
}

export default RFIDList;

