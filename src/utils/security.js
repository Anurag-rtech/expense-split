import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import * as LocalAuthentication from "expo-local-authentication";

const MPIN_KEY = "expense_split_mpin_hash";
const BIOMETRIC_ENABLED_KEY = "expense_split_biometric_enabled";
const LOCK_ENABLED_KEY = "expense_split_lock_enabled";

async function hashPin(pin) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, pin);
}

export async function setMpin(pin) {
  const hash = await hashPin(pin);
  await SecureStore.setItemAsync(MPIN_KEY, hash);
  await SecureStore.setItemAsync(LOCK_ENABLED_KEY, "true");
}

export async function verifyMpin(pin) {
  const stored = await SecureStore.getItemAsync(MPIN_KEY);
  if (!stored) return false;
  const hash = await hashPin(pin);
  return hash === stored;
}

export async function hasMpin() {
  const stored = await SecureStore.getItemAsync(MPIN_KEY);
  return !!stored;
}

export async function clearMpin() {
  await SecureStore.deleteItemAsync(MPIN_KEY);
  await SecureStore.deleteItemAsync(LOCK_ENABLED_KEY);
  await SecureStore.deleteItemAsync(BIOMETRIC_ENABLED_KEY);
}

export async function isLockEnabled() {
  const val = await SecureStore.getItemAsync(LOCK_ENABLED_KEY);
  return val === "true";
}

export async function setBiometricEnabled(enabled) {
  await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, enabled ? "true" : "false");
}

export async function isBiometricEnabled() {
  const val = await SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY);
  return val === "true";
}

export async function isBiometricAvailable() {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  const isEnrolled = await LocalAuthentication.isEnrolledAsync();
  return hasHardware && isEnrolled;
}

export async function promptBiometric() {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: "Unlock Expense Split",
    cancelLabel: "Use MPIN instead",
    disableDeviceFallback: true,
  });
  return result.success;
}
