import React from "react";
import { View, Text, StyleSheet } from "react-native";

const COLORS = ["#1B2A4A", "#2E7D32", "#8E24AA", "#EF6C00", "#00838F", "#AD1457"];

function colorFor(name = "") {
  const idx = name.charCodeAt(0) % COLORS.length;
  return COLORS[idx] || COLORS[0];
}

export default function MemberAvatar({ name, size = 36 }) {
  const initial = (name || "?").trim()[0]?.toUpperCase() || "?";
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colorFor(name) },
      ]}
    >
      <Text style={[styles.text, { fontSize: size * 0.42 }]}>{initial}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center" },
  text: { color: "#fff", fontWeight: "700" },
});
