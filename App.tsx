import React, { useRef, useState } from 'react';
import { StatusBar, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import NFCPage from './src/page/NFC_page';
import NFCList from './src/page/NFC_List';
import RFIDPage from './src/page/RFID_page';
import RFIDList from './src/page/RFID_List';
import Sidebar from './src/component/Sidebar';

const Stack = createStackNavigator();

function App() {
  const rfidListRef = useRef([]);
  const [sidebarVisible, setSidebarVisible] = useState(false);

  return (
    <NavigationContainer>
      {sidebarVisible && (
        <Sidebar onClose={() => setSidebarVisible(false)} />
      )}
      <Stack.Navigator 
        initialRouteName="NFC" 
        screenOptions={{ 
          headerShown: true,
          headerStyle: {
            backgroundColor: '#2D2A6E',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      >
        <Stack.Screen 
          name="NFC" 
          options={({ navigation }) => ({
            title: 'NFC Scanner',
            headerLeft: () => (
              <TouchableOpacity
                style={{ marginLeft: 8, backgroundColor: '#2D2A6E', padding: 8, borderRadius: 6 }}
                onPress={() => setSidebarVisible(true)}
              >
                <Image 
                  source={require('./src/assets/122.png')}
                  style={{ width: 24, height: 24, tintColor: '#FFC700' }}
                />
              </TouchableOpacity>
            ),
            headerRight: () => (
              <TouchableOpacity
                style={{
                  marginRight: 15,
                  backgroundColor: '#FFC700',
                  padding: 8,
                  borderRadius: 6,
                }}
                onPress={() => navigation.navigate('NFCList', { rfidList: rfidListRef.current })}
              >
                <Image 
                  source={require('./src/assets/history.png')}
                  style={{ width: 24, height: 24, tintColor: '#2D2A6E' }}
                />
              </TouchableOpacity>
            ),
          })}
        >
          {props => <NFCPage {...props} rfidListRef={rfidListRef} />}
        </Stack.Screen>
        <Stack.Screen 
          name="RFID" 
          options={({ navigation }) => ({
            title: 'RFID Scanner',
            headerLeft: () => (
              <TouchableOpacity
                style={{ marginLeft: 8, backgroundColor: '#2D2A6E', padding: 8, borderRadius: 6 }}
                onPress={() => setSidebarVisible(true)}
              >
                <Image 
                  source={require('./src/assets/122.png')}
                  style={{ width: 24, height: 24, tintColor: '#FFC700' }}
                />
              </TouchableOpacity>
            ),
            headerRight: () => (
              <TouchableOpacity
                style={{
                  marginRight: 15,
                  backgroundColor: '#FFC700',
                  padding: 8,
                  borderRadius: 6,
                }}
                onPress={() => navigation.navigate('RFIDList', { rfidList: rfidListRef.current })}
              >
                <Image 
                  source={require('./src/assets/history.png')}
                  style={{ width: 24, height: 24, tintColor: '#2D2A6E' }}
                />
              </TouchableOpacity>
            ),
          })}
        >
          {props => <RFIDPage {...props} rfidListRef={rfidListRef} />}
        </Stack.Screen>
        <Stack.Screen 
          name="NFCList" 
          component={NFCList}
          options={{
            title: 'NFC List',
          }}
        />
        <Stack.Screen 
          name="RFIDList" 
          component={RFIDList}
          options={{
            title: 'RFID List',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default App;