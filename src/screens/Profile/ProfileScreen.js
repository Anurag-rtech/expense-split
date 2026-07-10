import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import MemberAvatar from "../../components/MemberAvatar";

export default function ProfileScreen({ navigation }) {
  const { user, signOut } = useAuth();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  const loadProfile = () => {
    supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        setFullName(data?.full_name || "");
        setPhone(data?.phone || "");
      });
  };

  useEffect(() => {
    loadProfile();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadProfile();
    }, [])
  );

  const handleLogout = () => {
    Alert.alert("Log out?", "You can log back in anytime.", [
      { text: "Cancel", style: "cancel" },
      { text: "Log Out", style: "destructive", onPress: signOut },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ alignItems: "center", paddingTop: 60 }}>
      <MemberAvatar name={fullName} size={80} />
      <Text style={styles.name}>{fullName || "..."}</Text>
      <Text style={styles.email}>{user.email}</Text>
      {phone ? <Text style={styles.email}>{phone}</Text> : null}

      <View style={styles.menu}>
        <TouchableOpacity style={styles.menuRow} onPress={() => navigation.navigate("EditProfile")}>
          <Text style={styles.menuText}>Edit Profile</Text>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuRow} onPress={() => navigation.navigate("SecuritySettings")}>
          <Text style={styles.menuText}>Security (MPIN & Fingerprint)</Text>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  name: { fontSize: 20, fontWeight: "700", color: "#1B2A4A", marginTop: 16 },
  email: { fontSize: 14, color: "#888", marginTop: 4 },
  menu: { width: "100%", marginTop: 36, paddingHorizontal: 20 },
  menuRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  menuText: { fontSize: 15, color: "#333", fontWeight: "500" },
  chevron: { fontSize: 20, color: "#ccc" },
  logoutBtn: {
    marginTop: 40,
    backgroundColor: "#FFEBEE",
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 10,
  },
  logoutText: { color: "#C62828", fontWeight: "700" },
});
