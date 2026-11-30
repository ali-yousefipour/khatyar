import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { C, FONT, TYPE, SPACE } from '../theme';

export default function AccountFormHeader({ section, title, description }) {
  return <View style={styles.card}>

    <Text allowFontScaling accessibilityRole="header" style={styles.title}>{title}</Text>
    <Text allowFontScaling style={styles.description}>{description}</Text>
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#eef7f4', borderRadius: 20, padding: 18, marginBottom: 16 },
  section: { color: '#17634b', fontFamily: FONT.bold, fontSize: 13, textAlign: 'right' },
  title: { color: C.ink, fontFamily: FONT.bold, fontSize: TYPE.title, textAlign: 'right', marginVertical: 5 },
  description: { color: C.ink, fontFamily: FONT.regular, fontSize: TYPE.label, textAlign: 'right' },
});
