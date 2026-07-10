import React, { useEffect, useState } from "react";
import { ActivityIndicator, View, AppState } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "../context/AuthContext";
import { isLockEnabled } from "../utils/security";

import LoginScreen from "../screens/Auth/LoginScreen";
import SignupScreen from "../screens/Auth/SignupScreen";
import ForgotPasswordScreen from "../screens/Auth/ForgotPasswordScreen";

import DashboardScreen from "../screens/Home/DashboardScreen";
import PersonalExpensesScreen from "../screens/Personal/PersonalExpensesScreen";
import AddPersonalExpenseScreen from "../screens/Personal/AddPersonalExpenseScreen";
import GroupsListScreen from "../screens/Groups/GroupsListScreen";
import { CreateGroupScreen, JoinGroupScreen } from "../screens/Groups/CreateGroupScreen";
import GroupDetailScreen from "../screens/Groups/GroupDetailScreen";
import AddGroupExpenseScreen from "../screens/Groups/AddGroupExpenseScreen";
import SettleUpScreen from "../screens/Groups/SettleUpScreen";
import ProfileScreen from "../screens/Profile/ProfileScreen";
import EditProfileScreen from "../screens/Profile/EditProfileScreen";
import SecuritySettingsScreen from "../screens/Security/SecuritySettingsScreen";
import LockScreen from "../screens/Security/LockScreen";

const AuthStack = createNativeStackNavigator();
const RootStack = createNativeStackNavigator();
const PersonalStack = createNativeStackNavigator();
const GroupsStack = createNativeStackNavigator();
const ProfileStack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Signup" component={SignupScreen} />
      <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
    </AuthStack.Navigator>
  );
}

function PersonalNavigator() {
  return (
    <PersonalStack.Navigator screenOptions={{ headerTintColor: "#1B2A4A" }}>
      <PersonalStack.Screen
        name="PersonalList"
        component={PersonalExpensesScreen}
        options={{ headerShown: false }}
      />
      <PersonalStack.Screen
        name="AddPersonalExpense"
        component={AddPersonalExpenseScreen}
        options={{ title: "Add Expense" }}
      />
    </PersonalStack.Navigator>
  );
}

function GroupsNavigator() {
  return (
    <GroupsStack.Navigator screenOptions={{ headerTintColor: "#1B2A4A" }}>
      <GroupsStack.Screen name="GroupsList" component={GroupsListScreen} options={{ title: "Groups" }} />
      <GroupsStack.Screen name="CreateGroup" component={CreateGroupScreen} options={{ title: "New Group" }} />
      <GroupsStack.Screen name="JoinGroup" component={JoinGroupScreen} options={{ title: "Join Group" }} />
      <GroupsStack.Screen
        name="GroupDetail"
        component={GroupDetailScreen}
        options={{ headerShown: false }}
      />
      <GroupsStack.Screen
        name="AddGroupExpense"
        component={AddGroupExpenseScreen}
        options={{ title: "Add Group Expense" }}
      />
      <GroupsStack.Screen name="SettleUp" component={SettleUpScreen} options={{ title: "Settle Up" }} />
    </GroupsStack.Navigator>
  );
}

function ProfileNavigator() {
  return (
    <ProfileStack.Navigator screenOptions={{ headerTintColor: "#1B2A4A" }}>
      <ProfileStack.Screen name="ProfileMain" component={ProfileScreen} options={{ title: "Profile" }} />
      <ProfileStack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: "Edit Profile" }} />
      <ProfileStack.Screen
        name="SecuritySettings"
        component={SecuritySettingsScreen}
        options={{ title: "Security" }}
      />
    </ProfileStack.Navigator>
  );
}

function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#1B2A4A",
        tabBarInactiveTintColor: "#aaa",
        tabBarIcon: ({ color, size }) => {
          const icons = {
            Home: "home",
            Personal: "wallet",
            Groups: "people",
            Profile: "person-circle",
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tabs.Screen name="Home" component={DashboardScreen} />
      <Tabs.Screen name="Personal" component={PersonalNavigator} />
      <Tabs.Screen name="Groups" component={GroupsNavigator} />
      <Tabs.Screen name="Profile" component={ProfileNavigator} />
    </Tabs.Navigator>
  );
}

export default function AppNavigator() {
  const { session, loading } = useAuth();
  const [locked, setLocked] = useState(false);
  const [checkedLock, setCheckedLock] = useState(false);

  useEffect(() => {
    if (!session) {
      setCheckedLock(true);
      return;
    }
    isLockEnabled().then((enabled) => {
      setLocked(enabled);
      setCheckedLock(true);
    });
  }, [session]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active" && session) {
        isLockEnabled().then((enabled) => setLocked(enabled));
      }
    });
    return () => sub.remove();
  }, [session]);

  if (loading || !checkedLock) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color="#1B2A4A" />
      </View>
    );
  }

  if (session && locked) {
    return <LockScreen onUnlock={() => setLocked(false)} />;
  }

  return (
    <NavigationContainer>
      {session ? <MainTabs /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
