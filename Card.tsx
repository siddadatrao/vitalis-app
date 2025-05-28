import React from 'react';
import { View, Text, StyleSheet, ViewStyle, Pressable } from 'react-native';

interface CardProps {
  healthName: string;
  value: string | number;
  backgroundColor?: string;
  style?: ViewStyle;
  onPress?: () => void;
}

export const Card = ({ healthName, value, backgroundColor = '#97bfb4', style, onPress }: CardProps) => {
  const CardContent = () => (
    <View style={[onPress ? styles.cardPressable : styles.card, { backgroundColor }, style]}>
      <Text style={styles.healthName}>{healthName}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );

  if (onPress) {
    return (
      <Pressable 
        onPress={onPress} 
        style={({ pressed }) => [
          styles.pressableContainer,
          pressed && styles.pressedState
        ]}
      >
        <CardContent />
      </Pressable>
    );
  }

  return <CardContent />;
};

const styles = StyleSheet.create({
  pressableContainer: {
    marginVertical: '2%',
    marginHorizontal: '5%',
    height: 120,
    width: '40%',
  },
  pressedState: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  card: {
    borderRadius: 16,
    padding: 16,
    marginVertical: '2%',
    marginHorizontal: '5%',
    height: 120,
    width: '40%', 
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.8,
    shadowRadius: 12,
    elevation: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardPressable: {
    borderRadius: 16,
    padding: 16,
    height: '100%',
    width: '100%', 
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.8,
    shadowRadius: 12,
    elevation: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  healthName: {
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
    textTransform: 'capitalize',
  },
  value: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000',
  },
});