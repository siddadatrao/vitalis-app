import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, Dimensions, ScrollView } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { getApp } from '@react-native-firebase/app';
import { getAuth, deleteUser, signOut } from '@react-native-firebase/auth';

interface ProfileProps {
  navigation: NativeStackNavigationProp<any>;
  route: RouteProp<any>;
}

export default function Profile({ navigation, route }: ProfileProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  
  // Get screen dimensions for responsive design
  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently lost.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => confirmDeleteAccount(),
        },
      ]
    );
  };

  const confirmDeleteAccount = async () => {
    try {
      setIsDeleting(true);
      const auth = getAuth(getApp());
      const user = auth.currentUser;
      
      if (user) {
        await deleteUser(user);
        Alert.alert(
          'Account Deleted',
          'Your account has been successfully deleted.',
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate('Login'),
            },
          ]
        );
      } else {
        throw new Error('No user found');
      }
    } catch (error: any) {
      console.error('Error deleting account:', error);
      Alert.alert(
        'Error',
        `Failed to delete account: ${error.message}`,
        [
          {
            text: 'OK',
          },
        ]
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(getAuth(getApp()));
      navigation.navigate('Login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#F2F2E0',
      padding: Math.min(screenWidth * 0.03, 15),
      paddingTop: screenHeight * 0.08,
    },
    header: {
      backgroundColor: '#F8F4E3',
      padding: Math.min(screenWidth * 0.03, 15),
      borderRadius: Math.max(screenWidth * 0.04, 16),
      marginBottom: screenHeight * 0.03,
      borderWidth: 2,
      borderColor: '#E5E0D1',
      alignItems: 'center',
    },
    headerTitle: {
      fontSize: Math.max(screenWidth * 0.06, 22),
      fontWeight: '600',
      color: '#4A4A4A',
    },
    userInfoContainer: {
      backgroundColor: '#F8F4E3',
      padding: Math.min(screenWidth * 0.03, 15),
      borderRadius: Math.max(screenWidth * 0.04, 16),
      marginBottom: screenHeight * 0.02,
      borderWidth: 2,
      borderColor: '#E5E0D1',
    },
    userInfoLabel: {
      fontSize: Math.max(screenWidth * 0.035, 12),
      fontWeight: '500',
      color: '#666666',
      marginBottom: screenHeight * 0.005,
    },
    userInfoValue: {
      fontSize: Math.max(screenWidth * 0.04, 14),
      fontWeight: '600',
      color: '#4A4A4A',
      marginBottom: screenHeight * 0.015,
    },
    buttonContainer: {
      marginTop: screenHeight * 0.02,
    },
    button: {
      backgroundColor: '#ee975d',
      padding: screenWidth * 0.04,
      borderRadius: Math.max(screenWidth * 0.03, 12),
      marginBottom: screenHeight * 0.015,
      alignItems: 'center',
    },
    buttonText: {
      color: '#FFFFFF',
      fontSize: Math.max(screenWidth * 0.04, 14),
      fontWeight: '500',
    },
    dangerButton: {
      backgroundColor: '#e74c3c',
    },
    dangerButtonText: {
      color: '#FFFFFF',
    },
    loadingText: {
      color: '#FFFFFF',
      fontSize: Math.max(screenWidth * 0.035, 12),
    },
    backButton: {
      backgroundColor: '#ee975d',
      padding: screenWidth * 0.03,
      borderRadius: Math.max(screenWidth * 0.03, 12),
      alignItems: 'center',
      marginTop: screenHeight * 0.02,
    },
    backButtonText: {
      color: '#FFFFFF',
      fontSize: Math.max(screenWidth * 0.04, 14),
      fontWeight: '500',
    },
  });

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <View style={styles.userInfoContainer}>
        <Text style={styles.userInfoLabel}>Email</Text>
        <Text style={styles.userInfoValue}>{route.params?.userinfo?.name || 'No email'}</Text>
      </View>

      <View style={styles.buttonContainer}>
        <Pressable style={styles.button} onPress={handleSignOut}>
          <Text style={styles.buttonText}>Sign Out</Text>
        </Pressable>

        <Pressable 
          style={[styles.button, styles.dangerButton]} 
          onPress={handleDeleteAccount}
          disabled={isDeleting}
        >
          <Text style={[styles.buttonText, styles.dangerButtonText]}>
            {isDeleting ? 'Deleting...' : 'Delete Account'}
          </Text>
        </Pressable>

        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Back to Home</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
