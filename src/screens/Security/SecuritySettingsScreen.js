import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
  TextInput,
} from "react-native";
import {
  hasMpin,
  setMpin,
  clearMpin,
  isBiometricEnabled,
  setBiometricEnabled,
  isBiometricAvailable,
} from "../../utils/security";

export default function SecuritySettingsScreen() {
  const [mpinSet, setMpinSet] = useState(false);
  const [bioEnabled, setBioEnabledState] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [step1, setStep1] = useState("");
  const [step2, setStep2] = useState("");
  const [confirming, setConfirming] = useState(false);

  const refresh = async () => {
    setMpinSet(await hasMpin());
    setBioEnabledState(await isBiometricEnabled());
    setBioAvailable(await isBiometricAvailable());
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleSetupStart = () => {
    setStep1("");
    setStep2("");
    setConfirming(false);
    setShowSetup(true);
  };

  const handleDigit = (digit) => {
    if (!confirming) {
      const next = step1 + digit;
      setStep1(next);
      if (next.length === 4) setConfirming(true);
    } else {
      const next = step2 + digit;
      setStep2(next);
      if (next.length === 4) {
        if (next === step1) {
          setMpin(next).then(() => {
            setShowSetup(false);
            refresh();
            Alert.alert("MPIN set", "You'll need this to unlock the app.");
          });
        } else {
          Alert.alert("Didn't match", "Try setting your MPIN again.");
          setStep1("");
          setStep2("");
          setConfirming(false);
        }
      }
    }
  };

  const handleDisable = () => {
    Alert.alert("Disable MPIN lock?", "You'll no longer need a PIN to open the app.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Disable",
        style: "destructive",
        onPress: async () => {
          await clearMpin();
          refresh();
        },
      },
    ]);
  };

  const toggleBiometric = async (value) => {
    if (value && !mpinSet) {
      Alert.alert("Set up MPIN first", "Fingerprint unlock needs an MPIN as backup.");
      return;
    }
    await setBiometricEnabled(value);
    setBioEnabledState(value);
  };

  if (showSetup) {
    const current = confirming ? step2 : step1;
    return (
      <View style={styles.setupContainer}>
        <Text style={styles.setupTitle}>{confirming ? "Confirm your MPIN" : "Set a 4-digit MPIN"}</Text>
        <View style={styles.dotsRow}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={[styles.dot, i < current.length && styles.dotFilled]} />
          ))}
        </View>
        <TextInput
          style={styles.hiddenInput}
          keyboardType="number-pad"
          maxLength={4}
          value={current}
          onChangeText={(text) => {
            const digits = text.replace(/[^0-9]/g, "");
            if (!confirming) {
              setStep1(digits);
              if (digits.length === 4) setConfirming(true);
            } else {
              setStep2(digits);
              if (digits.length === 4) {
                if (digits === step1) {
                  setMpin(digits).then(() => {
                    setShowSetup(false);
                    refresh();
                    Alert.alert("MPIN set", "You'll need this to unlock the app.");
                  });
                } else {
                  Alert.alert("Didn't match", "Try setting your MPIN again.");
                  setStep1("");
                  setStep2("");
                  setConfirming(false);
                }
              }
            }
          }}
          autoFocus
        />
        <TouchableOpacity onPress={() => setShowSetup(false)}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.rowTitle}>App Lock (MPIN)</Text>
          <Text style={styles.rowSub}>{mpinSet ? "Enabled" : "Not set up"}</Text>
        </View>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={mpinSet ? handleDisable : handleSetupStart}
        >
          <Text style={styles.actionBtnText}>{mpinSet ? "Disable" : "Set up"}</Text>
        </TouchableOpacity>
      </View>

      {mpinSet && (
        <TouchableOpacity style={styles.changeLink} onPress={handleSetupStart}>
          <Text style={styles.changeLinkText}>Change MPIN</Text>
        </TouchableOpacity>
      )}

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.rowTitle}>Fingerprint / Face Unlock</Text>
          <Text style={styles.rowSub}>
            {!bioAvailable ? "Not available on this device" : "Use biometrics instead of MPIN"}
          </Text>
        </View>
        <Switch
          value={bioEnabled}
          onValueChange={toggleBiometric}
          disabled={!bioAvailable}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 20 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  rowTitle: { fontSize: 15, fontWeight: "600", color: "#1B2A4A" },
  rowSub: { fontSize: 12, color: "#888", marginTop: 2 },
  actionBtn: { backgroundColor: "#1B2A4A", paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8 },
  actionBtnText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  changeLink: { paddingVertical: 10 },
  changeLinkText: { color: "#2E7D32", fontSize: 13, fontWeight: "600" },
  setupContainer: { flex: 1, backgroundColor: "#1B2A4A", alignItems: "center", justifyContent: "center" },
  setupTitle: { color: "#fff", fontSize: 18, fontWeight: "700", marginBottom: 24 },
  dotsRow: { flexDirection: "row", gap: 16, marginBottom: 30 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: "#fff" },
  dotFilled: { backgroundColor: "#fff" },
  hiddenInput: { position: "absolute", opacity: 0, height: 1, width: 1 },
  cancelText: { color: "#cfd8e8", marginTop: 20 },
});
