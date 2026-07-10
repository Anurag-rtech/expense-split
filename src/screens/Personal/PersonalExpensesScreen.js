import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import ExpenseItem from "../../components/ExpenseItem";
import { formatINR } from "../../utils/currency";

export default function PersonalExpensesScreen({ navigation }) {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    const { data, error } = await supabase
      .from("personal_expenses")
      .select("*")
      .eq("user_id", user.id)
      .order("spent_at", { ascending: false });

    if (!error) setExpenses(data || []);
    setLoading(false);
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const total = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <Text style={styles.screenTitle}>Personal Expenses</Text>
        <Text style={styles.headerLabel}>Total spent</Text>
        <Text style={styles.headerAmount}>{formatINR(total)}</Text>
      </View>

      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 16 }}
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
          <ExpenseItem
            expense={item}
            onPress={() => navigation.navigate("AddPersonalExpense", { expense: item })}
          />
        )}
        ListEmptyComponent={
          !loading && (
            <Text style={styles.empty}>No expenses yet. Tap + to add one.</Text>
          )
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate("AddPersonalExpense")}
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
    padding: 24,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    marginBottom: 12,
  },
  screenTitle: { color: "#fff", fontSize: 18, fontWeight: "700", marginBottom: 16 },
  headerLabel: { color: "#cfd8e8", fontSize: 13 },
  headerAmount: { color: "#fff", fontSize: 30, fontWeight: "700", marginTop: 4 },
  empty: { textAlign: "center", color: "#999", marginTop: 40 },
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
