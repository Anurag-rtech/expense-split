import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Share,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import ExpenseItem from "../../components/ExpenseItem";
import MemberAvatar from "../../components/MemberAvatar";
import { formatINR } from "../../utils/currency";
import { computeGroupBalances, simplifyDebts } from "../../utils/splitCalculator";

export default function GroupDetailScreen({ route, navigation }) {
  const { groupId, groupName } = route.params;
  const { user } = useAuth();

  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [shares, setShares] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    const [{ data: groupData }, { data: memberRows }, { data: expenseRows }, { data: settlementRows }] =
      await Promise.all([
        supabase.from("groups").select("*").eq("id", groupId).single(),
        supabase
          .from("group_members")
          .select("user_id, profiles(id, full_name)")
          .eq("group_id", groupId),
        supabase
          .from("group_expenses")
          .select("*")
          .eq("group_id", groupId)
          .order("spent_at", { ascending: false }),
        supabase.from("settlements").select("*").eq("group_id", groupId),
      ]);

    setGroup(groupData);
    setMembers((memberRows || []).map((m) => ({ user_id: m.user_id, name: m.profiles?.full_name || "Member" })));
    setExpenses(expenseRows || []);
    setSettlements(settlementRows || []);

    const expenseIds = (expenseRows || []).map((e) => e.id);
    if (expenseIds.length > 0) {
      const { data: shareRows } = await supabase
        .from("expense_shares")
        .select("*")
        .in("expense_id", expenseIds);
      setShares(shareRows || []);
    } else {
      setShares([]);
    }

    setLoading(false);
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [groupId])
  );

  const nameFor = (userId) => members.find((m) => m.user_id === userId)?.name || "Member";

  const balances = computeGroupBalances({ expenses, shares, settlements, members });
  const myBalance = balances[user.id] || 0;
  const debts = simplifyDebts(balances);

  const handleShare = () => {
    if (!group) return;
    Share.share({
      message: `Join my "${group.name}" group on Expense Split! Use invite code: ${group.invite_code}`,
    });
  };

  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.topRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>‹ Back</Text>
          </TouchableOpacity>
          <Text style={styles.groupTitle} numberOfLines={1}>{groupName}</Text>
        </View>
        <View style={styles.avatarRow}>
          {members.slice(0, 5).map((m) => (
            <MemberAvatar key={m.user_id} name={m.name} size={32} />
          ))}
        </View>
        <TouchableOpacity onPress={handleShare} style={styles.inviteBtn}>
          <Text style={styles.inviteBtnText}>Invite: {group?.invite_code}</Text>
        </TouchableOpacity>

        <Text style={styles.balanceLabel}>
          {myBalance === 0 ? "You're settled up" : myBalance > 0 ? "You are owed" : "You owe"}
        </Text>
        <Text style={[styles.balanceAmount, { color: myBalance >= 0 ? "#7CFC9C" : "#FFB4B4" }]}>
          {formatINR(Math.abs(myBalance))}
        </Text>
      </View>

      {debts.length > 0 && (
        <View style={styles.debtsBox}>
          <Text style={styles.debtsTitle}>Suggested settlements</Text>
          {debts.map((d, i) => (
            <View key={i} style={styles.debtRow}>
              <Text style={styles.debtText}>
                {nameFor(d.from)} → {nameFor(d.to)}
              </Text>
              <Text style={styles.debtAmount}>{formatINR(d.amount)}</Text>
            </View>
          ))}
          <TouchableOpacity
            style={styles.settleBtn}
            onPress={() => navigation.navigate("SettleUp", { groupId, members, debts })}
          >
            <Text style={styles.settleBtnText}>Record a Settlement</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
        renderItem={({ item }) => (
          <ExpenseItem expense={item} subtitle={`Paid by ${nameFor(item.paid_by)}`} />
        )}
        ListEmptyComponent={
          !loading && <Text style={styles.empty}>No expenses yet. Add the first one.</Text>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate("AddGroupExpense", { groupId, members })}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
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
  topRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  backBtn: { marginRight: 10 },
  backText: { color: "#cfd8e8", fontSize: 15 },
  groupTitle: { color: "#fff", fontSize: 18, fontWeight: "700", flex: 1 },
  avatarRow: { flexDirection: "row", gap: -8, marginBottom: 8 },
  inviteBtn: { alignSelf: "flex-start", marginBottom: 12 },
  inviteBtnText: { color: "#9fb3d9", fontSize: 12, textDecorationLine: "underline" },
  balanceLabel: { color: "#cfd8e8", fontSize: 13 },
  balanceAmount: { fontSize: 26, fontWeight: "700", marginTop: 2 },
  debtsBox: {
    margin: 16,
    padding: 14,
    backgroundColor: "#F7F8FA",
    borderRadius: 12,
  },
  debtsTitle: { fontSize: 13, fontWeight: "700", color: "#555", marginBottom: 8 },
  debtRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  debtText: { fontSize: 13, color: "#333" },
  debtAmount: { fontSize: 13, fontWeight: "700", color: "#1B2A4A" },
  settleBtn: {
    marginTop: 10,
    backgroundColor: "#2E7D32",
    borderRadius: 8,
    padding: 10,
    alignItems: "center",
  },
  settleBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  empty: { textAlign: "center", color: "#999", marginTop: 30 },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#2E7D32",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
  },
  fabText: { color: "#fff", fontSize: 28, lineHeight: 30 },
});
