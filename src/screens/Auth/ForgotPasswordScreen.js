import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { supabase } from "../../lib/supabase";

export default function ForgotPasswordScreen({ navigation }) {
  const [step, setStep] = useState("request"); // request -> verify -> done
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async () => {
    if (!email.trim()) {
      Alert.alert("Missing email", "Enter the email on your account.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false },
    });
    setLoading(false);
    if (error) return Alert.alert("Error", error.message);
    setStep("verify");
    Alert.alert("Code sent", "Check your email for a 6-digit code.");
  };

  const handleVerifyAndReset = async () => {
    if (!otp.trim() || !newPassword || newPassword.length < 6) {
      Alert.alert("Missing info", "Enter the code and a password of at least 6 characters.");
      return;
    }
    setLoading(true);

    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: otp.trim(),
      type: "email",
    });

    if (verifyError) {
      setLoading(false);
      return Alert.alert("Invalid code", verifyError.message);
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    setLoading(false);
    if (updateError) return Alert.alert("Error", updateError.message);

    setStep("done");
  };

  if (step === "done") {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Password updated</Text>
        <Text style={styles.subtitle}>You're logged in with your new password.</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.reset({ index: 0, routes: [{ name: "Login" }] })}
        >
          <Text style={styles.buttonText}>Continue</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Text style={styles.title}>Reset Password</Text>

      {step === "request" && (
        <>
          <Text style={styles.subtitle}>Enter your account email to receive a reset code.</Text>
          <TextInput
            style={styles.input}
            placeholder="Email"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <TouchableOpacity style={styles.button} onPress={handleRequestCode} disabled={loading}>
            <Text style={styles.buttonText}>{loading ? "Sending..." : "Send Code"}</Text>
          </TouchableOpacity>
        </>
      )}

      {step === "verify" && (
        <>
          <Text style={styles.subtitle}>Enter the 6-digit code sent to {email}</Text>
          <TextInput
            style={styles.input}
            placeholder="6-digit code"
            keyboardType="number-pad"
            value={otp}
            onChangeText={setOtp}
          />
          <TextInput
            style={styles.input}
            placeholder="New password"
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
          />
          <TouchableOpacity style={styles.button} onPress={handleVerifyAndReset} disabled={loading}>
            <Text style={styles.buttonText}>{loading ? "Updating..." : "Reset Password"}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleRequestCode}>
            <Text style={styles.link}>Resend code</Text>
          </TouchableOpacity>
        </>
      )}

      <TouchableOpacity onPress={() => navigation.goBack()}>
        <Text style={styles.link}>Back to login</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: "#fff" },
  title: { fontSize: 24, fontWeight: "700", color: "#1B2A4A", textAlign: "center", marginBottom: 10 },
  subtitle: { fontSize: 13, color: "#666", textAlign: "center", marginBottom: 24 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    padding: 14,
    marginBottom: 14,
    fontSize: 16,
  },
  button: {
    backgroundColor: "#1B2A4A",
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  link: { color: "#2E7D32", textAlign: "center", marginTop: 18, fontSize: 14 },
});
