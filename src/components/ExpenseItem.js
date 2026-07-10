import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { formatINR, formatDate } from "../utils/currency";

export default function ExpenseItem({ expense, subtitle, onPress }) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.iconCircle}>
        <Text style={styles.iconText}>{expense.category?.[0] || "•"}</Text>
      </View>
      <View style={styles.middle}>
        <Text style={styles.title} numberOfLines={1}>
          {expense.title}
        </Text>
        <Text style={styles.sub}>{subtitle || formatDate(expense.spent_at)}</Text>
      </View>
      <Text style={styles.amount}>{formatINR(expense.amount)}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E8F5E9",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  iconText: { fontWeight: "700", color: "#2E7D32" },
  middle: { flex: 1 },
  title: { fontSize: 15, fontWeight: "600", color: "#1B2A4A" },
  sub: { fontSize: 12, color: "#888", marginTop: 2 },
  amount: { fontSize: 15, fontWeight: "700", color: "#1B2A4A" },
});
