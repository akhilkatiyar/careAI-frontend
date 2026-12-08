import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';

const SkincareIllustration = () => (
  <View style={styles.container}>
    <View style={styles.arch} />
    <Ionicons name="leaf" size={42} color="#6B54BC" style={styles.leaf} />
    <Ionicons name="leaf" size={28} color="#8C77D0" style={styles.leafSmall} />

    <View style={styles.tubeWrap}>
      <View style={styles.tubeCap} />
      <View style={styles.tube} />
    </View>

    <View style={styles.bottleWrap}>
      <View style={styles.pumpHead} />
      <View style={styles.pumpNeck} />
      <View style={styles.bottle} />
    </View>

    <View style={styles.jarWrap}>
      <View style={styles.jarLid} />
      <View style={styles.jar} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {width: 210, height: 210},
  arch: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 150,
    height: 200,
    borderTopLeftRadius: 75,
    borderTopRightRadius: 75,
    backgroundColor: '#E6DEF6',
  },
  leaf: {position: 'absolute', right: 70, bottom: 105, transform: [{rotate: '-20deg'}]},
  bottleWrap: {position: 'absolute', right: 66, bottom: 24, alignItems: 'center'},
  pumpHead: {
    width: 30,
    height: 7,
    borderRadius: 3,
      backgroundColor: '#6B54BC',
    alignSelf: 'flex-start',
    marginLeft: -6,
  },
  pumpNeck: {width: 10, height: 12, backgroundColor: '#6B54BC'},
  bottle: {
    width: 58,
    height: 110,
    borderRadius: 12,
    backgroundColor: '#A58CDE',
    shadowColor: '#4B3A8C',
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  jarWrap: {position: 'absolute', right: 0, bottom: 24, alignItems: 'center'},
  jarLid: {
    width: 62,
    height: 10,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    backgroundColor: '#6B54BC',
  },
  jar: {
    width: 62,
    height: 40,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    backgroundColor: '#BBA9E9',
    shadowColor: '#4B3A8C',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  leafSmall: {position: 'absolute', right: 112, bottom: 76, transform: [{rotate: '22deg'}]},
  tubeWrap: {position: 'absolute', left: 25, bottom: 24, alignItems: 'center', transform: [{rotate: '-7deg'}]},
  tubeCap: {width: 28, height: 9, borderRadius: 3, backgroundColor: '#6B54BC'},
  tube: {width: 38, height: 82, borderBottomLeftRadius: 10, borderBottomRightRadius: 10, backgroundColor: '#FFFFFF'},
});

export default SkincareIllustration;
