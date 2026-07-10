import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from "react-native";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import MemberAvatar from "../../components/MemberAvatar";
import { splitEqual, splitExact, splitByPercentage } from "../../utils/splitCalculator";

const CATEGORIES = ["Food", "Travel", "Stay", "Shopping", "Entertainment", "Other"];
const SPLIT_TYPES = [
  { key: "equal", label: "Equal" },
  { key: "exact", label: "Exact ₹" },
  { key: "percentage", label: "Percentage" },
];

export default function AddGroupExpenseScreen({ route, navigation }) {
  const { groupId, members } = route.params;
  const { user } = useAuth();

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Other");
  const [paidBy, setPaidBy] = useState(user.id);
  const [splitType, setSplitType] = useState("equal");
  const [selectedMembers, setSelectedMembers] = useState(members.map((m) => m.user_id));
  const [exactAmounts, setExactAmounts] = useState({});
  const [percentages, setPercentages] = useState({});
  const [saving, setSaving] = useState(false);

  const toggleMember = (userId) => {
    setSelectedMembers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSave = async () => {
    const amt = parseFloat(amount);
    if (!title.trim() || !amt || amt <= 0) {
      Alert.alert("Missing info", "Enter a title and valid amount.");
      return;
    }
    if (selectedMembers.length === 0) {
      Alert.alert("Select members", "Choose at least one person to split with.");
      return;
    }

    let computedShares;

    if (splitType === "equal") {
      computedShares = splitEqual(amt, selectedMembers);
    } else if (splitType === "exact") {
      const exact = selectedMembers.map((id) => ({
        userId: id,
        amount: parseFloat(exactAmounts[id] || "0"),
      }));
      const result = splitExact(amt, exact);
      if (!result.valid) {
        Alert.alert("Doesn't add up", "Exact amounts must sum to the total.");
        return;
      }
      computedShares = result.shares;
    } else {
      const pct = selectedMembers.map((id) => ({
        userId: id,
        percent: parseFloat(percentages[id] || "0"),
      }));
      const result = splitByPercentage(amt, pct);
      if (!result.valid) {
        Alert.alert("Doesn't add up", "Percentages must sum to 100%.");
        return;
      }
      computedShares = result.shares;
    }

    setSaving(true);

    const { data: expense, error } = await supabase
      .from("group_expenses")
      .insert({
        group_id: groupId,
        paid_by: paidBy,
        title: title.trim(),
        amount: amt,
        category,
        split_type: splitType,
      })
      .select()
      .single();

    if (error) {
      setSaving(false);
      return Alert.alert("Error", error.message);
    }

    const shareRows = computedShares.map((s) => ({
      expense_id: expense.id,
      user_id: s.userId,
      share_amount: s.shareAmount,
    }));

    const { error: shareError } = await supabase.from("expense_shares").insert(shareRows);

    setSaving(false);
    if (shareError) return Alert.alert("Error", shareError.message);

    navigation.goBack();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.label}>Title</Text>
      <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="e.g. Dinner at cafe" />

      <Text style={styles.label}>Amount (₹)</Text>
      <TextInput
        style={styles.input}
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="0.00"
      />

      <Text style={styles.label}>Category</Text>
      <View style={styles.chipRow}>
        {CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c}
            style={[styles.chip, category === c && styles.chipActive]}
            onPress={() => setCategory(c)}
          >
            <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Paid by</Text>
      <View style={styles.chipRow}>
        {members.map((m) => (
          <TouchableOpacity
            key={m.user_id}
            style={[styles.chip, paidBy === m.user_id && styles.chipActive]}
            onPress={() => setPaidBy(m.user_id)}
          >
            <Text style={[styles.chipText, paidBy === m.user_id && styles.chipTextActive]}>
              {m.user_id === user.id ? "You" : m.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Split type</Text>
      <View style={styles.chipRow}>
        {SPLIT_TYPES.map((s) => (
          <TouchableOpacity
            key={s.key}
            style={[styles.chip, splitType === s.key && styles.chipActive]}
            onPress={() => setSplitType(s.key)}
          >
            <Text style={[styles.chipText, splitType === s.key && styles.chipTextActive]}>
              {s.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Split among</Text>
      {members.map((m) => (
        <View key={m.user_id} style={styles.memberRow}>
          <TouchableOpacity
            style={styles.memberSelectRow}
            onPress={() => toggleMember(m.user_id)}
          >
            <View style={[styles.checkbox, selectedMembers.includes(m.user_id) && styles.checkboxActive]} />
            <MemberAvatar name={m.name} size={28} />
            <Text style={styles.memberName}>{m.user_id === user.id ? "You" : m.name}</Text>
          </TouchableOpacity>

          {selectedMembers.includes(m.user_id) && splitType === "exact" && (
            <TextInput
              style={styles.smallInput}
              placeholder="₹0"
              keyboardType="decimal-pad"
              value={exactAmounts[m.user_id] || ""}
              onChangeText={(v) => setExactAmounts((prev) => ({ ...prev, [m.user_id]: v }))}
            />
          )}
          {selectedMembers.includes(m.user_id) && splitType === "percentage" && (
            <TextInput
              style={styles.smallInput}
              placeholder="0%"
              keyboardType="decimal-pad"
              value={percentages[m.user_id] || ""}
              onChangeText={(v) => setPercentages((prev) => ({ ...prev, [m.user_id]: v }))}
            />
          )}
        </View>
      ))}

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
        <Text style={styles.saveBtnText}>{saving ? "Saving..." : "Add Expense"}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  label: { fontSize: 13, fontWeight: "600", color: "#555", marginTop: 18, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 10, padding: 12, fontSize: 16 },
  chipRow: { flexDirection: "row", flexWrap: "wrap" },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#ddd",
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: { backgroundColor: "#1B2A4A", borderColor: "#1B2A4A" },
  chipText: { color: "#555", fontSize: 13 },
  chipTextActive: { color: "#fff" },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  memberSelectRow: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: "#ccc",
  },
  checkboxActive: { backgroundColor: "#2E7D32", borderColor: "#2E7D32" },
  memberName: { fontSize: 14, color: "#333" },
  smallInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 8,
    width: 80,
    textAlign: "right",
  },
  saveBtn: {
    backgroundColor: "#2E7D32",
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    marginTop: 28,
    marginBottom: 40,
  },
  saveBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
