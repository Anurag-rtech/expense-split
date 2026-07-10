import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useAuth } from "../../context/AuthContext";

export default function LoginScreen({ navigation }) {
  const { signIn } = useAuth();
  const [mode, setMode] = useState("email"); // "email" | "phone"
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!identifier || !password) {
      Alert.alert("Missing fields", `Enter both ${mode} and password.`);
      return;
    }
    setLoading(true);
    const value = mode === "phone" && !identifier.startsWith("+")
      ? `+91${identifier.trim()}`
      : identifier.trim();
    const { error } = await signIn(value, password);
    setLoading(false);
    if (error) Alert.alert("Login failed", error.message);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Text style={styles.title}>Expense Split</Text>
      <Text style={styles.subtitle}>Track personal spends & split with groups</Text>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, mode === "email" && styles.toggleBtnActive]}
          onPress={() => {
            setMode("email");
            setIdentifier("");
          }}
        >
          <Text style={[styles.toggleText, mode === "email" && styles.toggleTextActive]}>Email</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, mode === "phone" && styles.toggleBtnActive]}
          onPress={() => {
            setMode("phone");
            setIdentifier("");
          }}
        >
          <Text style={[styles.toggleText, mode === "phone" && styles.toggleTextActive]}>Mobile</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.input}
        placeholder={mode === "email" ? "Email" : "Mobile number"}
        autoCapitalize="none"
        keyboardType={mode === "email" ? "email-address" : "phone-pad"}
        value={identifier}
        onChangeText={setIdentifier}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity onPress={() => navigation.navigate("ForgotPassword")}>
        <Text style={styles.forgotLink}>Forgot password?</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? "Logging in..." : "Log In"}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate("Signup")}>
        <Text style={styles.link}>Don't have an account? Sign up</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: "#fff" },
  title: { fontSize: 28, fontWeight: "700", color: "#1B2A4A", textAlign: "center" },
  subtitle: { fontSize: 14, color: "#666", textAlign: "center", marginTop: 6, marginBottom: 24 },
  toggleRow: {
    flexDirection: "row",
    backgroundColor: "#F0F1F4",
    borderRadius: 10,
    padding: 4,
    marginBottom: 20,
  },
  toggleBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: "center" },
  toggleBtnActive: { backgroundColor: "#1B2A4A" },
  toggleText: { color: "#666", fontWeight: "600", fontSize: 13 },
  toggleTextActive: { color: "#fff" },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    padding: 14,
    marginBottom: 14,
    fontSize: 16,
  },
  forgotLink: { color: "#2E7D32", textAlign: "right", marginBottom: 18, fontSize: 13 },
  button: {
    backgroundColor: "#1B2A4A",
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  link: { color: "#2E7D32", textAlign: "center", marginTop: 20, fontSize: 14 },
});
