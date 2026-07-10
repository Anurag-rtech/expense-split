import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from "react-native";
import { supabase } from "../../lib/supabase";
import { formatINR } from "../../utils/currency";

export default function SettleUpScreen({ route, navigation }) {
  const { groupId, members, debts } = route.params;
  const [selectedDebt, setSelectedDebt] = useState(debts[0] || null);
  const [amount, setAmount] = useState(debts[0] ? String(debts[0].amount) : "");
  const [saving, setSaving] = useState(false);

  const nameFor = (userId) => members.find((m) => m.user_id === userId)?.name || "Member";

  const handleSelectDebt = (d) => {
    setSelectedDebt(d);
    setAmount(String(d.amount));
  };

  const handleConfirm = async () => {
    const amt = parseFloat(amount);
    if (!selectedDebt || !amt || amt <= 0) {
      Alert.alert("Missing info", "Choose a settlement and enter a valid amount.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("settlements").insert({
      group_id: groupId,
      paid_by: selectedDebt.from,
      paid_to: selectedDebt.to,
      amount: amt,
    });
    setSaving(false);
    if (error) return Alert.alert("Error", error.message);
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.label}>Select a settlement</Text>
      {debts.map((d, i) => (
        <TouchableOpacity
          key={i}
          style={[
            styles.debtOption,
            selectedDebt === d && styles.debtOptionActive,
          ]}
          onPress={() => handleSelectDebt(d)}
        >
          <Text style={styles.debtOptionText}>
            {nameFor(d.from)} pays {nameFor(d.to)}
          </Text>
          <Text style={styles.debtOptionAmount}>{formatINR(d.amount)}</Text>
        </TouchableOpacity>
      ))}

      <Text style={styles.label}>Amount settled (₹)</Text>
      <TextInput
        style={styles.input}
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
      />

      <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm} disabled={saving}>
        <Text style={styles.confirmBtnText}>
          {saving ? "Recording..." : "Confirm Settlement"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  label: { fontSize: 13, fontWeight: "600", color: "#555", marginTop: 16, marginBottom: 8 },
  debtOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#ddd",
    marginBottom: 8,
  },
  debtOptionActive: { borderColor: "#2E7D32", backgroundColor: "#E8F5E9" },
  debtOptionText: { fontSize: 14, color: "#333" },
  debtOptionAmount: { fontSize: 14, fontWeight: "700", color: "#1B2A4A" },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 10, padding: 12, fontSize: 16 },
  confirmBtn: {
    backgroundColor: "#2E7D32",
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    marginTop: 28,
  },
  confirmBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
