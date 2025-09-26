import React from 'react';
import { View, Text, StyleSheet, ViewStyle, Pressable, Dimensions } from 'react-native';

interface CardProps {
  healthName: string;
  value: string | number;
  backgroundColor?: string;
  style?: ViewStyle;
  onPress?: () => void;
}

export const Card = ({ healthName, value, backgroundColor = '#97bfb4', style, onPress }: CardProps) => {
  // Get screen dimensions for responsive design
  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;
  
  // Calculate responsive card dimensions
  // Detect if this is a tablet/iPad (width > 768px)
  const isTablet = screenWidth > 768;
  const cardWidth = isTablet 
    ? Math.min(screenWidth * 0.38, 300) // 38% of screen width, max 300px for iPad
    : Math.min(screenWidth * 0.38, 200); // 38% of screen width, max 200px for phones
  
  // Use fixed card height that works well for the container
  const cardHeight = Math.min(screenHeight * 0.12, 120); // 12% of screen height, max 120px
  
  // Define responsive styles
  const responsiveStyles = StyleSheet.create({
    pressableContainer: {
      marginVertical: screenHeight * 0.008, // 0.8% of screen height
      marginHorizontal: isTablet ? screenWidth * 0.003 : screenWidth * 0.008, // 0.3% for iPad, 0.8% for phones
      height: cardHeight,
      width: cardWidth,
    },
    card: {
      borderRadius: Math.max(screenWidth * 0.04, 16), // 4% of screen width, min 16
      padding: Math.max(Math.min(screenWidth * 0.04, cardHeight * 0.15), 8), // Responsive to card height
      marginVertical: screenHeight * 0.008, // 0.8% of screen height
      marginHorizontal: isTablet ? screenWidth * 0.003 : screenWidth * 0.008, // 0.3% for iPad, 0.8% for phones
      height: cardHeight,
      width: cardWidth,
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
      borderRadius: Math.max(screenWidth * 0.04, 16), // 4% of screen width, min 16
      padding: Math.max(Math.min(screenWidth * 0.04, cardHeight * 0.15), 8), // Responsive to card height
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
      fontSize: Math.max(Math.min(screenWidth * 0.035, cardHeight * 0.15), 10), // Responsive to card height
      color: '#333',
      marginBottom: Math.min(screenHeight * 0.008, cardHeight * 0.1), // Responsive to card height
      textTransform: 'capitalize',
      textAlign: 'center',
    },
    value: {
      fontSize: Math.max(Math.min(screenWidth * 0.06, cardHeight * 0.25), 16), // Responsive to card height
      fontWeight: 'bold',
      color: '#000',
      textAlign: 'center',
    },
  });

  const CardContent = () => (
    <View style={[onPress ? responsiveStyles.cardPressable : responsiveStyles.card, { backgroundColor }, style]}>
      <Text style={responsiveStyles.healthName}>{healthName}</Text>
      <Text style={responsiveStyles.value}>{value}</Text>
    </View>
  );

  if (onPress) {
    return (
      <Pressable 
        onPress={onPress} 
        style={({ pressed }) => [
          responsiveStyles.pressableContainer,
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
  pressedState: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
});