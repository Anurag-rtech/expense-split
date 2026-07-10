import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFocusEffect } from "@react-navigation/native";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { formatINR } from "../../utils/currency";
import { computeGroupBalances } from "../../utils/splitCalculator";

export default function DashboardScreen({ navigation }) {
  const { user } = useAuth();
  const [personalTotal, setPersonalTotal] = useState(0);
  const [groupSummaries, setGroupSummaries] = useState([]);
  const [netGroupBalance, setNetGroupBalance] = useState(0);

  const load = async () => {
    const { data: personalExpenses } = await supabase
      .from("personal_expenses")
      .select("amount")
      .eq("user_id", user.id);
    setPersonalTotal((personalExpenses || []).reduce((s, e) => s + Number(e.amount), 0));

    const { data: memberships } = await supabase
      .from("group_members")
      .select("group_id, groups(id, name)")
      .eq("user_id", user.id);

    const groups = (memberships || []).map((m) => m.groups).filter(Boolean);
    let totalNet = 0;
    const summaries = [];

    for (const g of groups) {
      const [{ data: members }, { data: expenses }, { data: settlements }] = await Promise.all([
        supabase.from("group_members").select("user_id").eq("group_id", g.id),
        supabase.from("group_expenses").select("id, amount, paid_by").eq("group_id", g.id),
        supabase.from("settlements").select("*").eq("group_id", g.id),
      ]);

      const expenseIds = (expenses || []).map((e) => e.id);
      let shares = [];
      if (expenseIds.length > 0) {
        const { data: shareRows } = await supabase
          .from("expense_shares")
          .select("*")
          .in("expense_id", expenseIds);
        shares = shareRows || [];
      }

      const balances = computeGroupBalances({
        expenses: expenses || [],
        shares,
        settlements: settlements || [],
        members: members || [],
      });
      const myBalance = balances[user.id] || 0;
      totalNet += myBalance;
      summaries.push({ id: g.id, name: g.name, balance: myBalance });
    }

    setGroupSummaries(summaries);
    setNetGroupBalance(Math.round(totalNet * 100) / 100);
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  return (
    <ScrollView style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.greeting}>Overview</Text>
        <View style={styles.statRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Personal spend</Text>
            <Text style={styles.statValue}>{formatINR(personalTotal)}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>
              {netGroupBalance >= 0 ? "Group: you're owed" : "Group: you owe"}
            </Text>
            <Text
              style={[
                styles.statValue,
                { color: netGroupBalance >= 0 ? "#7CFC9C" : "#FFB4B4" },
              ]}
            >
              {formatINR(Math.abs(netGroupBalance))}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your groups</Text>
        {groupSummaries.length === 0 && (
          <Text style={styles.empty}>No groups yet. Create one from the Groups tab.</Text>
        )}
        {groupSummaries.map((g) => (
          <TouchableOpacity
            key={g.id}
            style={styles.groupRow}
            onPress={() =>
              navigation.navigate("Groups", {
                screen: "GroupDetail",
                params: { groupId: g.id, groupName: g.name },
              })
            }
          >
            <Text style={styles.groupName}>{g.name}</Text>
            <Text
              style={[
                styles.groupBalance,
                { color: g.balance >= 0 ? "#2E7D32" : "#C62828" },
              ]}
            >
              {g.balance === 0 ? "Settled" : formatINR(Math.abs(g.balance))}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    backgroundColor: "#1B2A4A",
    padding: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  greeting: { color: "#fff", fontSize: 20, fontWeight: "700", marginBottom: 14 },
  statRow: { flexDirection: "row", gap: 12 },
  statBox: { flex: 1, backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 12, padding: 14 },
  statLabel: { color: "#cfd8e8", fontSize: 12 },
  statValue: { color: "#fff", fontSize: 20, fontWeight: "700", marginTop: 4 },
  section: { padding: 20 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#1B2A4A", marginBottom: 10 },
  empty: { color: "#999", fontSize: 13 },
  groupRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  groupName: { fontSize: 14, color: "#333", fontWeight: "600" },
  groupBalance: { fontSize: 14, fontWeight: "700" },
});
