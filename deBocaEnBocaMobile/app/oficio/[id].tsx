import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { getApiBase } from "@/lib/api";

type ProfilePayload = {
  id: number;
  bio: string | null;
  phone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  yearsExperience: number | null;
  avgRating: number | null;
  reviewCount: number | null;
  contactLinkClicks: number | null;
  createdAt: string;
  userName: string | null;
  userImage: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  categoryIcon: string | null;
  neighborhoodName: string | null;
  address: string | null;
  provincia: string | null;
  localidad: string | null;
  languages: string | null;
  priceBand: string | null;
  acceptsUrgent: boolean | null;
  favoriteCount: number;
  isFavorite: boolean;
};

function trackContactClick(profileId: number) {
  const base = getApiBase();
  if (!base) return;
  void fetch(`${base}/api/oficios/${profileId}/contact-click`, { method: "POST" });
}

export default function OficioProfileScreen() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const profileId = typeof rawId === "string" ? parseInt(rawId, 10) : NaN;

  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfilePayload | null>(null);

  const baseOk = !!getApiBase();

  const load = useCallback(async () => {
    if (!baseOk) {
      setError("Falta EXPO_PUBLIC_API_BASE");
      setLoading(false);
      return;
    }
    if (Number.isNaN(profileId) || profileId < 1) {
      setError("ID de perfil inválido");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const base = getApiBase();
      const headers: HeadersInit = {};
      if (token.trim()) {
        headers.Authorization = `Bearer ${token.trim()}`;
      }
      const r = await fetch(`${base}/api/oficios/${profileId}`, { headers });
      if (r.status === 404) {
        setProfile(null);
        setError("Perfil no encontrado o no público.");
        return;
      }
      if (!r.ok) {
        const t = await r.text();
        throw new Error(t || r.statusText);
      }
      const data = (await r.json()) as { profile: ProfilePayload };
      setProfile(data.profile);
    } catch (e) {
      setProfile(null);
      setError(e instanceof Error ? e.message : "Error al cargar");
    } finally {
      setLoading(false);
    }
  }, [baseOk, profileId, token]);

  useEffect(() => {
    void load();
  }, [load]);

  const openWhatsApp = (whatsapp: string) => {
    trackContactClick(profileId);
    const n = whatsapp.replace(/\D/g, "");
    void Linking.openURL(`https://wa.me/${n}`);
  };

  const openTel = (phone: string) => {
    trackContactClick(profileId);
    void Linking.openURL(`tel:${phone}`);
  };

  const openInstagram = (handle: string) => {
    trackContactClick(profileId);
    const h = handle.replace(/^@/, "");
    void Linking.openURL(`https://instagram.com/${h}`);
  };

  const title = profile?.userName?.split(" ")[0] ?? "Oficio";

  return (
    <>
      <Stack.Screen options={{ title }} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
        {!baseOk && (
          <Text style={styles.warn}>Configurá EXPO_PUBLIC_API_BASE apuntando al backend.</Text>
        )}

        <Text style={styles.label}>Token Bearer (opcional, para estado de favorito)</Text>
        <TextInput
          style={styles.input}
          value={token}
          onChangeText={setToken}
          placeholder="Bearer opcional"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Pressable style={styles.secondaryBtn} onPress={() => void load()}>
          <Text style={styles.secondaryBtnText}>Recargar perfil</Text>
        </Pressable>

        {loading && (
          <View style={styles.centered}>
            <ActivityIndicator size="large" />
          </View>
        )}

        {!loading && error && <Text style={styles.err}>{error}</Text>}

        {!loading && profile && (
          <View style={styles.card}>
            <Text style={styles.name}>{profile.userName ?? "Profesional"}</Text>
            {profile.categoryName && (
              <Text style={styles.meta}>
                {profile.categoryIcon ? `${profile.categoryIcon} ` : ""}
                {profile.categoryName}
              </Text>
            )}
            {(profile.neighborhoodName || profile.localidad) && (
              <Text style={styles.meta}>
                {[profile.neighborhoodName, profile.localidad].filter(Boolean).join(" · ")}
              </Text>
            )}
            <Text style={styles.rating}>
              {Number(profile.avgRating ?? 0).toFixed(1)} ★ · {profile.reviewCount ?? 0} reseñas
            </Text>

            <View style={styles.stats}>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Favoritos</Text>
                <Text style={styles.statValue}>{profile.favoriteCount}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Enlaces</Text>
                <Text style={styles.statValue}>{Number(profile.contactLinkClicks ?? 0)}</Text>
              </View>
              {token.trim() ? (
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>En tu lista</Text>
                  <Text style={styles.statValue}>{profile.isFavorite ? "Sí" : "No"}</Text>
                </View>
              ) : null}
            </View>

            {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}

            <Text style={styles.section}>Contacto</Text>
            {profile.whatsapp ? (
              <Pressable style={[styles.btn, styles.wa]} onPress={() => openWhatsApp(profile.whatsapp!)}>
                <Text style={styles.btnText}>WhatsApp</Text>
              </Pressable>
            ) : null}
            {profile.phone ? (
              <Pressable style={[styles.btn, styles.phone]} onPress={() => openTel(profile.phone!)}>
                <Text style={styles.btnTextDark}>Llamar</Text>
              </Pressable>
            ) : null}
            {profile.instagram ? (
              <Pressable
                style={[styles.btn, styles.ig]}
                onPress={() => openInstagram(profile.instagram!)}
              >
                <Text style={styles.btnText}>Instagram</Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: "#fff" },
  container: { padding: 20, paddingBottom: 40 },
  warn: { color: "#b45309", marginBottom: 12, fontSize: 14 },
  label: { fontSize: 13, color: "#64748b", marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: 10,
  },
  secondaryBtn: {
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  secondaryBtnText: { color: "#2563eb", fontWeight: "600", fontSize: 15 },
  centered: { paddingVertical: 24, alignItems: "center" },
  err: { color: "#b91c1c", marginBottom: 12 },
  card: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 16,
    backgroundColor: "#f8fafc",
  },
  name: { fontSize: 22, fontWeight: "700", color: "#0f172a", marginBottom: 4 },
  meta: { fontSize: 14, color: "#64748b", marginBottom: 2 },
  rating: { fontSize: 15, color: "#334155", marginTop: 8, marginBottom: 12 },
  stats: { borderTopWidth: 1, borderTopColor: "#e2e8f0", paddingTop: 12, marginBottom: 12, gap: 8 },
  statRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statLabel: { fontSize: 14, color: "#64748b" },
  statValue: { fontSize: 15, fontWeight: "600", color: "#0f172a" },
  bio: { fontSize: 15, lineHeight: 22, color: "#1e293b", marginBottom: 12 },
  section: { fontSize: 16, fontWeight: "600", color: "#0f172a", marginBottom: 10 },
  btn: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, marginBottom: 8, alignItems: "center" },
  wa: { backgroundColor: "#25D366" },
  phone: { backgroundColor: "#eff6ff", borderWidth: 1, borderColor: "#bfdbfe" },
  ig: { backgroundColor: "#E1306C" },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  btnTextDark: { color: "#1d4ed8", fontWeight: "700", fontSize: 16 },
});
