import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiFetch, getApiBase } from "@/lib/api";

type Kind = "budget" | "completion";

type JobDoc = {
  id: number;
  kind: Kind;
  status: string;
  clientName: string | null;
  clientPhone: string | null;
  updatedAt: string;
};

export default function JobDocumentsScreen() {
  const [token, setToken] = useState("");
  const [kind, setKind] = useState<Kind>("budget");
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<JobDoc[]>([]);

  const baseOk = !!getApiBase();

  const load = useCallback(async () => {
    if (!baseOk || !token.trim()) {
      Alert.alert("Configuración", "Necesitás EXPO_PUBLIC_API_BASE y un token Bearer válido.");
      return;
    }
    setLoading(true);
    try {
      const r = await apiFetch(`/api/oficios/me/job-documents?kind=${kind}`, token, { method: "GET" });
      if (r.status === 404) {
        setRows([]);
        Alert.alert("Feature desactivado", "Activá FEATURE_JOB_DOCUMENTS en el servidor.");
        return;
      }
      if (!r.ok) {
        const t = await r.text();
        throw new Error(t || r.statusText);
      }
      const data = (await r.json()) as JobDoc[];
      setRows(Array.isArray(data) ? data : []);
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [baseOk, token, kind]);

  async function createDraft() {
    if (!baseOk || !token.trim()) return;
    setLoading(true);
    try {
      const body =
        kind === "budget"
          ? {
              kind: "budget",
              clientName: "Cliente",
              clientPhone: null,
              payload: { materials: [], laborAmount: 0, tax: 0, currency: "ARS", notes: "" },
            }
          : {
              kind: "completion",
              clientName: "Cliente",
              clientPhone: null,
              payload: { workDescription: "Descripción del trabajo" },
            };
      const r = await apiFetch("/api/oficios/me/job-documents", token, {
        method: "POST",
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        const t = await r.text();
        throw new Error(t || r.statusText);
      }
      await load();
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.hint}>
        Base API: {baseOk ? getApiBase() : "(definí EXPO_PUBLIC_API_BASE en .env)"}
      </Text>
      <TextInput
        style={styles.input}
        placeholder="Token Bearer (sesión)"
        secureTextEntry
        value={token}
        onChangeText={setToken}
        autoCapitalize="none"
      />
      <View style={styles.row}>
        <Pressable
          style={[styles.chip, kind === "budget" && styles.chipOn]}
          onPress={() => setKind("budget")}
        >
          <Text style={styles.chipText}>Presupuesto</Text>
        </Pressable>
        <Pressable
          style={[styles.chip, kind === "completion" && styles.chipOn]}
          onPress={() => setKind("completion")}
        >
          <Text style={styles.chipText}>Fin de obra</Text>
        </Pressable>
      </View>
      <View style={styles.actions}>
        <Pressable style={styles.btn} onPress={() => void load()}>
          <Text style={styles.btnText}>Listar</Text>
        </Pressable>
        <Pressable style={styles.btnSecondary} onPress={() => void createDraft()}>
          <Text style={styles.btnSecondaryText}>Nuevo borrador</Text>
        </Pressable>
      </View>
      {loading ? (
        <ActivityIndicator style={{ marginTop: 16 }} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => String(item.id)}
          style={{ marginTop: 16 }}
          ListEmptyComponent={<Text style={styles.empty}>Sin documentos. Listá o creá uno.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                #{item.id} · {item.clientName ?? "Sin nombre"} · {item.status}
              </Text>
              <Text style={styles.cardMeta}>{new Date(item.updatedAt).toLocaleString("es-AR")}</Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#f8fafc" },
  hint: { fontSize: 12, color: "#64748b", marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    backgroundColor: "#fff",
  },
  row: { flexDirection: "row", gap: 8, marginBottom: 12 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: "#e2e8f0",
  },
  chipOn: { backgroundColor: "#bfdbfe" },
  chipText: { fontWeight: "600", color: "#0f172a" },
  actions: { flexDirection: "row", gap: 8 },
  btn: { backgroundColor: "#2563eb", paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8 },
  btnText: { color: "#fff", fontWeight: "700" },
  btnSecondary: {
    borderWidth: 1,
    borderColor: "#94a3b8",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  btnSecondaryText: { fontWeight: "600", color: "#0f172a" },
  empty: { color: "#64748b", textAlign: "center", marginTop: 24 },
  card: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  cardTitle: { fontWeight: "600", color: "#0f172a" },
  cardMeta: { fontSize: 12, color: "#64748b", marginTop: 4 },
});
