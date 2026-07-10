import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { formatINR } from "../utils/currency";

// balance > 0 => "you are owed", balance < 0 => "you owe"
export default function BalanceCard({ balance }) {
  const isPositive = balance >= 0;
  return (
    <View style={[styles.card, { backgroundColor: isPositive ? "#E8F5E9" : "#FFEBEE" }]}>
      <Text style={styles.label}>
        {balance === 0 ? "You're settled up" : isPositive ? "You are owed" : "You owe"}
      </Text>
      <Text style={[styles.amount, { color: isPositive ? "#2E7D32" : "#C62828" }]}>
        {formatINR(Math.abs(balance))}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    padding: 18,
    alignItems: "center",
    marginVertical: 12,
  },
  label: { fontSize: 13, color: "#555", marginBottom: 4 },
  amount: { fontSize: 28, fontWeight: "700" },
});
