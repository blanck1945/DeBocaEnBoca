import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>De boca a boca</Text>
      <Text style={styles.sub}>App móvil (paridad mínima con el dashboard web).</Text>
      <Link href="/job-documents" style={styles.link}>
        Presupuestos y fin de obra →
      </Link>
      <Link href="/oficio/1" style={styles.link}>
        Ficha de profesional (ej. id 1) →
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: "center", backgroundColor: "#fff" },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 8 },
  sub: { fontSize: 15, color: "#64748b", marginBottom: 24 },
  link: { fontSize: 16, color: "#2563eb", fontWeight: "600" },
});
