import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Vibration } from "react-native";
import {
  verifyMpin,
  isBiometricEnabled,
  isBiometricAvailable,
  promptBiometric,
} from "../../utils/security";

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, "bio", 0, "del"];

export default function LockScreen({ onUnlock }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);

  useEffect(() => {
    (async () => {
      const enabled = await isBiometricEnabled();
      const available = await isBiometricAvailable();
      setBioAvailable(enabled && available);
      if (enabled && available) {
        tryBiometric();
      }
    })();
  }, []);

  const tryBiometric = async () => {
    const success = await promptBiometric();
    if (success) onUnlock();
  };

  const handlePress = async (key) => {
    if (key === "bio") {
      tryBiometric();
      return;
    }
    if (key === "del") {
      setPin((p) => p.slice(0, -1));
      setError(false);
      return;
    }
    const next = pin + String(key);
    setPin(next);
    setError(false);

    if (next.length === 4) {
      const valid = await verifyMpin(next);
      if (valid) {
        onUnlock();
      } else {
        setError(true);
        Vibration.vibrate(200);
        setTimeout(() => setPin(""), 400);
      }
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Enter MPIN</Text>
      <View style={styles.dotsRow}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i < pin.length && styles.dotFilled,
              error && styles.dotError,
            ]}
          />
        ))}
      </View>
      {error && <Text style={styles.errorText}>Incorrect MPIN</Text>}

      <View style={styles.keypad}>
        {DIGITS.map((key, i) => (
          <TouchableOpacity
            key={i}
            style={styles.key}
            onPress={() => handlePress(key)}
            disabled={key === "bio" && !bioAvailable}
          >
            <Text style={styles.keyText}>
              {key === "del" ? "⌫" : key === "bio" ? (bioAvailable ? "🔒" : "") : key}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#1B2A4A", alignItems: "center", justifyContent: "center" },
  title: { color: "#fff", fontSize: 20, fontWeight: "700", marginBottom: 30 },
  dotsRow: { flexDirection: "row", gap: 16, marginBottom: 10 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: "#fff" },
  dotFilled: { backgroundColor: "#fff" },
  dotError: { borderColor: "#FF6B6B", backgroundColor: "#FF6B6B" },
  errorText: { color: "#FF6B6B", marginTop: 10, marginBottom: 10 },
  keypad: {
    marginTop: 40,
    width: 280,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  key: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  keyText: { color: "#fff", fontSize: 26, fontWeight: "600" },
});
