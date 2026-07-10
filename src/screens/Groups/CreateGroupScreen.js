import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";

export function CreateGroupScreen({ navigation }) {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert("Missing name", "Give your group a name.");
      return;
    }
    setSaving(true);

    // TEMP DEBUG — decode the actual access token to see what role/sub Postgres receives
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    let decoded = "no token";
    if (token) {
      try {
        const payload = token.split(".")[1];
        const json = decodeURIComponent(
          atob(payload.replace(/-/g, "+").replace(/_/g, "/"))
            .split("")
            .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
            .join("")
        );
        decoded = JSON.stringify(JSON.parse(json), null, 2);
      } catch (e) {
        decoded = "decode error: " + e.message;
      }
    }
    Alert.alert("Token claims", decoded);
    // END TEMP DEBUG

    const { data: group, error } = await supabase
      .from("groups")
      .insert({ name: name.trim(), description: description.trim(), created_by: user.id })
      .select()
      .single();

    if (error) {
      setSaving(false);
      return Alert.alert("Error", error.message);
    }

    const { error: memberError } = await supabase
      .from("group_members")
      .insert({ group_id: group.id, user_id: user.id });

    setSaving(false);
    if (memberError) return Alert.alert("Error", memberError.message);

    navigation.replace("GroupDetail", { groupId: group.id, groupName: group.name });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Group name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="e.g. Goa Trip, Flatmates"
      />

      <Text style={styles.label}>Description (optional)</Text>
      <TextInput
        style={styles.input}
        value={description}
        onChangeText={setDescription}
        placeholder="What's this group for?"
      />

      <TouchableOpacity style={styles.button} onPress={handleCreate} disabled={saving}>
        <Text style={styles.buttonText}>{saving ? "Creating..." : "Create Group"}</Text>
      </TouchableOpacity>
    </View>
  );
}

export function JoinGroupScreen({ navigation }) {
  const { user } = useAuth();
  const [code, setCode] = useState("");
  const [joining, setJoining] = useState(false);

  const handleJoin = async () => {
    if (!code.trim()) return;
    setJoining(true);

    const { data: group, error } = await supabase
      .from("groups")
      .select("id, name")
      .eq("invite_code", code.trim().toLowerCase())
      .single();

    if (error || !group) {
      setJoining(false);
      return Alert.alert("Not found", "No group matches that invite code.");
    }

    const { error: joinError } = await supabase
      .from("group_members")
      .insert({ group_id: group.id, user_id: user.id });

    setJoining(false);
    if (joinError && !joinError.message.includes("duplicate")) {
      return Alert.alert("Error", joinError.message);
    }

    navigation.replace("GroupDetail", { groupId: group.id, groupName: group.name });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Invite code</Text>
      <TextInput
        style={styles.input}
        value={code}
        onChangeText={setCode}
        placeholder="Enter 8-character code"
        autoCapitalize="none"
      />
      <TouchableOpacity style={styles.button} onPress={handleJoin} disabled={joining}>
        <Text style={styles.buttonText}>{joining ? "Joining..." : "Join Group"}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 20 },
  label: { fontSize: 13, fontWeight: "600", color: "#555", marginTop: 16, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
  },
  button: {
    backgroundColor: "#2E7D32",
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    marginTop: 28,
  },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
