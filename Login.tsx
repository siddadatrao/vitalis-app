import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions,
} from 'react-native';
import { getApp } from '@react-native-firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, FirebaseAuthTypes } from '@react-native-firebase/auth';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { FormData, userInfo } from './types';


export default function Login({ navigation }: { navigation: NativeStackNavigationProp<any> }) {
  
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    password: '',
  });

  const [userInfo, setUserInfo] = useState<userInfo>({
    name: '', 
    user_id: '',
  })

  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const [initializing, setInitializing] = useState(true);

  const [errors, setErrors] = useState<Partial<FormData>>({});
  
  // Get screen dimensions for responsive design
  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;

  // Define responsive styles based on screen dimensions
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#F2F2E0',
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'center',
    },
    formContainer: {
      padding: Math.min(screenWidth * 0.05, 20), 
      width: '100%',
      maxWidth: Math.min(screenWidth * 0.95, 600), 
      alignSelf: 'center',
    },
    title: {
      fontSize: Math.max(screenWidth * 0.07, 24), 
      fontWeight: '600',
      color: '#4A4A4A',
      marginBottom: screenHeight * 0.04, 
      textAlign: 'center',
    },
    inputContainer: {
      marginBottom: screenHeight * 0.025,
    },
    label: {
      fontSize: Math.max(screenWidth * 0.04, 14),
      color: '#4A4A4A',
      marginBottom: screenHeight * 0.01, 
    },
    input: {
      backgroundColor: '#FFFFFF',
      padding: screenWidth * 0.04,
      borderRadius: Math.max(screenWidth * 0.03, 8), 
      borderWidth: 1,
      borderColor: '#E5E0D1',
      fontSize: Math.max(screenWidth * 0.04, 14), 
    },
    errorText: {
      color: '#FF6B6B',
      fontSize: Math.max(screenWidth * 0.035, 12), 
      marginTop: screenHeight * 0.006,
    },
    button: {
      backgroundColor: '#F8F4E3',
      padding: screenWidth * 0.04, 
      borderRadius: Math.max(screenWidth * 0.03, 8), 
      alignItems: 'center',
      marginTop: screenHeight * 0.012, 
      borderWidth: 2,
      borderColor: '#E5E0D1',
    },
    buttonText: {
      color: '#4A4A4A',
      fontSize: Math.max(screenWidth * 0.04, 14), 
      fontWeight: '500',
    },
    switchButton: {
      marginTop: screenHeight * 0.025, 
      alignItems: 'center',
    },
    switchButtonText: {
      color: '#4A4A4A',
      fontSize: Math.max(screenWidth * 0.035, 12),
    },
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(getAuth(getApp()), currentUser => {
      console.log('Auth state changed:', currentUser ? 'User logged in' : 'User logged out');
      setUser(currentUser);
      
      // If user is already logged in, navigate to Home
      if (currentUser) {
        const userData: userInfo = {
          name: currentUser.displayName || currentUser.email?.split('@')[0] || 'User',
          user_id: currentUser.uid
        };
        navigation.navigate('Home', {userinfo: userData});
      }
      
      setInitializing(false);
    });
    return unsubscribe;
  }, [navigation]);

  const validateForm = () => {
    const newErrors: Partial<FormData> = {};
    
    if (!isLogin && !formData.name.trim()) {
      newErrors.name = 'Name is required';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }
    
    if (!formData.password.trim()) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      if (!isLogin){
        createUserWithEmailAndPassword(getAuth(getApp()), formData.email, formData.password)
        .then((fbuser) => {
          console.log('User account created & signed in!');
          const user = fbuser.user;
          
          const userData: userInfo = {
            name: formData.name || user.displayName || formData.email.split('@')[0],
            user_id: user.uid
          };
          
          setUserInfo(userData);

          navigation.navigate('Home', {userinfo: userData})
        })
        .catch(error => {
          if (error.code === 'auth/email-already-in-use') {
            console.log('That email address is already in use!');
          }

          if (error.code === 'auth/invalid-email') {
            console.log('That email address is invalid!');
          }

          console.error(error);
        });
      } else {
        signInWithEmailAndPassword(getAuth(getApp()), formData.email, formData.password)
        .then((fbuser) => {
          console.log('User account signed in!');
          const user = fbuser.user;
          
          const userData: userInfo = {
            name: formData.name || user.displayName || formData.email.split('@')[0],
            user_id: user.uid
          };
          
          setUserInfo(userData);

          console.log('User account created & signed in!');
          navigation.navigate('Home', {userinfo: userData})
        })
        .catch(error => {
          if (error.code === 'auth/user-not-found') {
            console.log('No user found with this email.');
          } else if (error.code === 'auth/wrong-password') {
            console.log('Incorrect password.');
          } else if (error.code === 'auth/invalid-email') {
            console.log('Invalid email format.');
          } else if (error.code === 'auth/user-disabled') {
            console.log('This user account has been disabled.');
          } else {
            console.error('Sign-in error:', error);
          }
        });
      }
    }
  };

  // Show loading while checking authentication state
  if (initializing) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.title}>Loading...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.formContainer}>
          <Text style={styles.title}>{isLogin ? 'Welcome Back' : 'Create Account'}</Text>
          
          {!isLogin && (
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your name"
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
              />
              {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
            </View>
          )}

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              keyboardType="email-address"
              autoCapitalize="none"
              value={formData.email}
              onChangeText={(text) => setFormData({ ...formData, email: text })}
            />
            {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
          </View>



          <View style={styles.inputContainer}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              secureTextEntry
              value={formData.password}
              onChangeText={(text) => setFormData({ ...formData, password: text })}
            />
            {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
          </View>

          <Pressable style={styles.button} onPress={handleSubmit}>
            <Text style={styles.buttonText}>
              {isLogin ? 'Login' : 'Sign Up'}
            </Text>
          </Pressable>

          <Pressable 
            style={styles.switchButton} 
            onPress={() => setIsLogin(!isLogin)}
          >
            <Text style={styles.switchButtonText}>
              {isLogin ? "Don't have an account? Sign Up" : 'Already have an account? Login'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

