import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  KeyboardAvoidingView,
  KeyboardTypeOptions,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type NotificationType = "success" | "info" | "alarm" | "danger";

interface NotificationData {
  visible: boolean;
  type: NotificationType;
  title: string;
  message: string;
  time: string;
}

interface HafalanItem {
  id: string;
  judul: string;
  kategori: string;
  targetJumlah: number;
  tercapai: number;
  timerDetik: number;
  remainingTime: number;
}

interface FormPayload {
  judul: string;
  kategori: string;
  targetJumlah: number;
  timerDetik: number;
}

interface FormErrors {
  judul?: string;
  targetJumlah?: string;
  timerDetik?: string;
}

interface RealtimeNotificationProps {
  notification: NotificationData;
  onHide: () => void;
}

interface CustomInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  keyboardType?: KeyboardTypeOptions;
}

interface FormSectionProps {
  onSubmit: (data: FormPayload) => void;
  selectedData: HafalanItem | null;
  onCancelEdit: () => void;
}

interface ListItemProps {
  item: HafalanItem;
  onEdit: (item: HafalanItem) => void;
  onDelete: (id: string) => void;
  onIncrementProgress: (id: string) => void;
  onTriggerReminder: (item: HafalanItem) => void;
}

function RealtimeNotification({
  notification,
  onHide,
}: RealtimeNotificationProps) {
  const slideAnim = useRef(new Animated.Value(-140)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const hideBanner = useCallback(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -140,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => onHide());
  }, [opacityAnim, slideAnim, onHide]);

  useEffect(() => {
    if (!notification.visible) return;

    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 16,
        friction: 7,
        tension: 50,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      hideBanner();
    }, 3500);

    return () => clearTimeout(timer);
  }, [notification, slideAnim, opacityAnim, hideBanner]);

  if (!notification.visible) return null;

  const themeMap: Record<
    NotificationType,
    { bg: string; border: string; badge: string; icon: string }
  > = {
    success: {
      bg: "#064e3b",
      border: "#10b981",
      badge: "BERHASIL",
      icon: "✨",
    },
    info: { bg: "#0c4a6e", border: "#38bdf8", badge: "UPDATE", icon: "🔔" },
    alarm: {
      bg: "#4c1d95",
      border: "#a855f7",
      badge: "WAKTU HAFALAN",
      icon: "⏰",
    },
    danger: { bg: "#7f1d1d", border: "#f87171", badge: "DIHAPUS", icon: "🗑️" },
  };

  const currentTheme = themeMap[notification.type] || themeMap.info;

  return (
    <Animated.View
      style={[
        styles.notifContainer,
        {
          backgroundColor: currentTheme.bg,
          borderColor: currentTheme.border,
          transform: [{ translateY: slideAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      <View style={styles.notifIconWrap}>
        <Text style={styles.notifIcon}>{currentTheme.icon}</Text>
      </View>
      <View style={styles.notifContent}>
        <View style={styles.notifHeaderRow}>
          <Text style={[styles.notifBadge, { color: currentTheme.border }]}>
            {currentTheme.badge}
          </Text>
          <Text style={styles.notifTime}>{notification.time}</Text>
        </View>
        <Text style={styles.notifTitle}>{notification.title}</Text>
        <Text style={styles.notifMessage}>{notification.message}</Text>
      </View>
      <TouchableOpacity onPress={hideBanner} style={styles.notifCloseBtn}>
        <Text style={styles.notifCloseText}>✕</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

function CustomInput({
  label,
  value,
  onChangeText,
  error,
  keyboardType = "default",
}: CustomInputProps) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={[styles.textInput, error ? styles.textInputError : null]}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
      />
      {error ? <Text style={styles.errorText}>⚠️ {error}</Text> : null}
    </View>
  );
}

function FormSection({
  onSubmit,
  selectedData,
  onCancelEdit,
}: FormSectionProps) {
  const [judul, setJudul] = useState("");
  const [kategori, setKategori] = useState("Kosakata");
  const [targetJumlah, setTargetJumlah] = useState("");
  const [timerDetik, setTimerDetik] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  const kategoriList = ["Kosakata", "Materi Kuliah"];

  useEffect(() => {
    if (selectedData) {
      setJudul(selectedData.judul);
      setKategori(selectedData.kategori);
      setTargetJumlah(String(selectedData.targetJumlah));
      setTimerDetik(
        selectedData.timerDetik ? String(selectedData.timerDetik) : "",
      );
      setErrors({});
    } else {
      resetForm();
    }
  }, [selectedData]);

  const resetForm = () => {
    setJudul("");
    setKategori("Kosakata");
    setTargetJumlah("");
    setTimerDetik("");
    setErrors({});
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    if (!judul.trim()) {
      newErrors.judul = "Judul target hafalan wajib diisi";
    } else if (judul.trim().length < 3) {
      newErrors.judul = "Judul minimal terdiri dari 3 karakter";
    }

    if (!targetJumlah.trim()) {
      newErrors.targetJumlah = "Jumlah target wajib diisi";
    } else if (isNaN(Number(targetJumlah)) || Number(targetJumlah) <= 0) {
      newErrors.targetJumlah =
        "Masukkan angka target yang valid (lebih dari 0)";
    }

    if (
      timerDetik.trim() &&
      (isNaN(Number(timerDetik)) || Number(timerDetik) < 5)
    ) {
      newErrors.timerDetik = "Timer pengingat minimal 5 detik";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFormSubmit = () => {
    if (!validateForm()) return;

    onSubmit({
      judul: judul.trim(),
      kategori,
      targetJumlah: Number(targetJumlah),
      timerDetik: timerDetik.trim() ? Number(timerDetik) : 0,
    });

    if (!selectedData) {
      resetForm();
    }
  };

  return (
    <View style={styles.formCard}>
      <View style={styles.formHeaderRow}>
        <Text style={styles.formTitle}>
          {selectedData
            ? "✏️ Mode Edit Target Hafalan"
            : "➕ Tambah Target Hafalan Baru"}
        </Text>
        {selectedData && (
          <View style={styles.editModeBadge}>
            <Text style={styles.editModeBadgeText}>EDITING</Text>
          </View>
        )}
      </View>

      <CustomInput
        label="Judul Hafalan"
        value={judul}
        onChangeText={setJudul}
        error={errors.judul}
      />

      <Text style={styles.inputLabel}>Kategori Hafalan</Text>
      <View style={styles.categoryRow}>
        {kategoriList.map((item) => {
          const active = kategori === item;
          return (
            <TouchableOpacity
              key={item}
              onPress={() => setKategori(item)}
              style={[styles.categoryChip, active && styles.categoryChipActive]}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  active && styles.categoryChipTextActive,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.rowInputs}>
        <View style={styles.halfInput}>
          <CustomInput
            label="Jumlah Target"
            value={targetJumlah}
            onChangeText={setTargetJumlah}
            keyboardType="numeric"
            error={errors.targetJumlah}
          />
        </View>
        <View style={styles.halfInput}>
          <CustomInput
            label="Pengingat Live (Detik)"
            value={timerDetik}
            onChangeText={setTimerDetik}
            keyboardType="numeric"
            error={errors.timerDetik}
          />
        </View>
      </View>

      <View style={styles.formButtonRow}>
        <TouchableOpacity
          style={[styles.submitBtn, selectedData && styles.submitBtnUpdate]}
          onPress={handleFormSubmit}
        >
          <Text style={styles.submitBtnText}>
            {selectedData ? "Simpan Perubahan" : "Simpan Target & Aktifkan"}
          </Text>
        </TouchableOpacity>

        {selectedData && (
          <TouchableOpacity style={styles.cancelBtn} onPress={onCancelEdit}>
            <Text style={styles.cancelBtnText}>Batal</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

function ListItem({
  item,
  onEdit,
  onDelete,
  onIncrementProgress,
  onTriggerReminder,
}: ListItemProps) {
  const progressPercent = Math.min(
    100,
    Math.round((item.tercapai / item.targetJumlah) * 100),
  );
  const isCompleted = item.tercapai >= item.targetJumlah;

  return (
    <View style={[styles.itemCard, isCompleted && styles.itemCardCompleted]}>
      <View style={styles.itemTopRow}>
        <View style={styles.categoryTag}>
          <Text style={styles.categoryTagText}>{item.kategori}</Text>
        </View>

        {item.remainingTime > 0 ? (
          <View style={styles.timerBadgeActive}>
            <Text style={styles.timerBadgeText}>⏳ {item.remainingTime}d</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.pingBtn}
            onPress={() => onTriggerReminder(item)}
          >
            <Text style={styles.pingBtnText}>🔔 Tes Notif</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text
        style={[styles.itemTitle, isCompleted && styles.itemTitleCompleted]}
      >
        {item.judul}
      </Text>

      <View style={styles.progressHeader}>
        <Text style={styles.progressLabel}>
          Progres: {item.tercapai} / {item.targetJumlah} hafal
        </Text>
        <Text
          style={[styles.progressPercent, isCompleted && { color: "#4ade80" }]}
        >
          {progressPercent}%
        </Text>
      </View>

      <View style={styles.progressBarBg}>
        <View
          style={[
            styles.progressBarFill,
            {
              width: `${progressPercent}%`,
              backgroundColor: isCompleted ? "#4ade80" : "#38bdf8",
            },
          ]}
        />
      </View>

      <View style={styles.itemActionRow}>
        <TouchableOpacity
          style={[
            styles.progressAddBtn,
            isCompleted && styles.progressAddBtnDone,
          ]}
          onPress={() => onIncrementProgress(item.id)}
        >
          <Text style={styles.progressAddBtnText}>
            {isCompleted ? "✅ Tuntas" : "+1 poin"}
          </Text>
        </TouchableOpacity>

        <View style={styles.crudBtns}>
          <TouchableOpacity style={styles.editBtn} onPress={() => onEdit(item)}>
            <Text style={styles.editBtnText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => onDelete(item.id)}
          >
            <Text style={styles.deleteBtnText}>Hapus</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export default function App() {
  const [items, setItems] = useState<HafalanItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<HafalanItem | null>(null);
  const [notification, setNotification] = useState<NotificationData>({
    visible: false,
    type: "info",
    title: "",
    message: "",
    time: "",
  });

  const flatListRef = useRef<FlatList<HafalanItem>>(null);

  const handleHideNotification = useCallback(() => {
    setNotification((prev) => ({ ...prev, visible: false }));
  }, []);

  const triggerNotification = (
    type: NotificationType,
    title: string,
    message: string,
  ) => {
    const now = new Date();
    const timeString = now.toTimeString().split(" ")[0].slice(0, 5);

    if (type === "alarm" || type === "danger") {
      Vibration.vibrate([0, 120, 80, 180]);
    } else {
      Vibration.vibrate(70);
    }

    setNotification({
      visible: true,
      type,
      title,
      message,
      time: timeString,
    });
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setItems((prevItems) =>
        prevItems.map((item) => {
          if (item.remainingTime > 1) {
            return { ...item, remainingTime: item.remainingTime - 1 };
          } else if (item.remainingTime === 1) {
            triggerNotification(
              "alarm",
              `Waktunya Murojaah: ${item.judul}`,
              `Progres kamu ${item.tercapai}/${item.targetJumlah} hafal (${item.kategori}). Yuk lanjutkan sekarang!`,
            );
            return { ...item, remainingTime: 0 };
          }
          return item;
        }),
      );
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleSelectEdit = (data: HafalanItem) => {
    setSelectedItem({ ...data });
    flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
    triggerNotification(
      "info",
      "Mode Edit Aktif",
      `Silakan ubah data target "${data.judul}" pada form di atas.`,
    );
  };

  const handleSubmit = (formData: FormPayload) => {
    if (selectedItem) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === selectedItem.id
            ? {
                ...item,
                judul: formData.judul,
                kategori: formData.kategori,
                targetJumlah: formData.targetJumlah,
                tercapai: Math.min(item.tercapai, formData.targetJumlah),
                timerDetik: formData.timerDetik,
                remainingTime: formData.timerDetik,
              }
            : item,
        ),
      );
      triggerNotification(
        "info",
        "Target Hafalan Diperbarui",
        `"${formData.judul}" berhasil diupdate${
          formData.timerDetik
            ? ` dengan pengingat ${formData.timerDetik} detik.`
            : "."
        }`,
      );
      setSelectedItem(null);
    } else {
      const newItem: HafalanItem = {
        id: Date.now().toString(),
        judul: formData.judul,
        kategori: formData.kategori,
        targetJumlah: formData.targetJumlah,
        tercapai: 0,
        timerDetik: formData.timerDetik,
        remainingTime: formData.timerDetik,
      };
      setItems((prev) => [newItem, ...prev]);
      triggerNotification(
        "success",
        "Target Baru Ditambahkan",
        `"${formData.judul}" masuk daftar${
          formData.timerDetik
            ? `. Notifikasi pengingat aktif dalam ${formData.timerDetik} detik!`
            : "."
        }`,
      );
    }
  };

  const handleIncrementProgress = (id: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const nextValue =
            item.tercapai < item.targetJumlah ? item.tercapai + 1 : 0;
          if (nextValue === item.targetJumlah) {
            triggerNotification(
              "success",
              "🎉 Target Hafalan Tercapai 100%!",
              `Mantap! Kamu udah menyelesaikan "${item.judul}".`,
            );
          } else {
            triggerNotification(
              "info",
              "Progres Hafalan Bertambah",
              `"${item.judul}" kini mencapai ${nextValue}/${item.targetJumlah} hafal.`,
            );
          }
          return { ...item, tercapai: nextValue };
        }
        return item;
      }),
    );
  };

  const handleDelete = (id: string) => {
    const target = items.find((i) => i.id === id);
    setItems((prev) => prev.filter((item) => item.id !== id));
    if (selectedItem && selectedItem.id === id) {
      setSelectedItem(null);
    }
    if (target) {
      triggerNotification(
        "danger",
        "Target Hafalan Dihapus",
        `"${target.judul}" telah dihapus dari daftar aktif.`,
      );
    }
  };

  const handleManualReminder = (item: HafalanItem) => {
    triggerNotification(
      "alarm",
      `Pengingat Hafalan: ${item.judul}`,
      `Sisa target: ${item.targetJumlah - item.tercapai} lagi pada kategori ${item.kategori}.`,
    );
  };

  const totalSelesai = items.filter((i) => i.tercapai >= i.targetJumlah).length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      <RealtimeNotification
        notification={notification}
        onHide={handleHideNotification}
      />

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <FlatList
          ref={flatListRef}
          data={items}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View>
              <View style={styles.headerContainer}>
                <View>
                  <Text style={styles.headerTitle}>MemoPulse Tracker</Text>
                  <Text style={styles.headerSubtitle}>
                    CRUD Target Hafalan & Live Notification
                  </Text>
                </View>
                <View style={styles.statsBadge}>
                  <Text style={styles.statsNumber}>
                    {totalSelesai}/{items.length}
                  </Text>
                  <Text style={styles.statsLabel}>Tuntas</Text>
                </View>
              </View>

              <FormSection
                onSubmit={handleSubmit}
                selectedData={selectedItem}
                onCancelEdit={() => setSelectedItem(null)}
              />

              <View style={styles.sectionTitleRow}>
                <Text style={styles.sectionTitle}>Daftar Target Hafalan</Text>
                <Text style={styles.sectionCount}>{items.length} Item</Text>
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <ListItem
              item={item}
              onEdit={handleSelectEdit}
              onDelete={handleDelete}
              onIncrementProgress={handleIncrementProgress}
              onTriggerReminder={handleManualReminder}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Belum Ada Target Hafalan</Text>
              <Text style={styles.emptyDesc}>
                Isi form di atas untuk membuat target hafalan pertamamu.
              </Text>
            </View>
          }
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#0f172a",
  },
  container: {
    flex: 1,
    backgroundColor: "#0f172a",
  },
  listContent: {
    padding: 18,
    paddingBottom: 40,
  },
  notifContainer: {
    position: "absolute",
    top: Platform.OS === "android" ? 24 : 44,
    left: 16,
    right: 16,
    zIndex: 999,
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 12,
  },
  notifIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  notifIcon: {
    fontSize: 20,
  },
  notifContent: {
    flex: 1,
  },
  notifHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  notifBadge: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  notifTime: {
    fontSize: 10,
    color: "#cbd5e1",
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#f8fafc",
  },
  notifMessage: {
    fontSize: 12,
    color: "#e2e8f0",
    marginTop: 2,
  },
  notifCloseBtn: {
    padding: 6,
    marginLeft: 6,
  },
  notifCloseText: {
    color: "#cbd5e1",
    fontSize: 14,
    fontWeight: "bold",
  },
  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
    marginTop: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#38bdf8",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#94a3b8",
    marginTop: 2,
  },
  statsBadge: {
    backgroundColor: "#1e293b",
    borderColor: "#334155",
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: "center",
  },
  statsNumber: {
    fontSize: 16,
    fontWeight: "800",
    color: "#4ade80",
  },
  statsLabel: {
    fontSize: 10,
    color: "#94a3b8",
  },
  formCard: {
    backgroundColor: "#1e293b",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#334155",
    marginBottom: 22,
  },
  formHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  formTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#f8fafc",
  },
  editModeBadge: {
    backgroundColor: "#0284c7",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  editModeBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#f8fafc",
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#cbd5e1",
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#f8fafc",
    fontSize: 13,
  },
  textInputError: {
    borderColor: "#f87171",
  },
  errorText: {
    color: "#f87171",
    fontSize: 11,
    marginTop: 4,
  },
  categoryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  categoryChip: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 11,
  },
  categoryChipActive: {
    backgroundColor: "#0284c7",
    borderColor: "#38bdf8",
  },
  categoryChipText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  categoryChipTextActive: {
    color: "#f8fafc",
  },
  rowInputs: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  halfInput: {
    flex: 1,
  },
  formButtonRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  submitBtn: {
    flex: 1,
    backgroundColor: "#38bdf8",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  submitBtnUpdate: {
    backgroundColor: "#4ade80",
  },
  submitBtnText: {
    color: "#0f172a",
    fontWeight: "800",
    fontSize: 13,
  },
  cancelBtn: {
    backgroundColor: "#334155",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: "center",
  },
  cancelBtnText: {
    color: "#f8fafc",
    fontWeight: "600",
    fontSize: 13,
  },
  sectionTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#f8fafc",
  },
  sectionCount: {
    fontSize: 12,
    color: "#94a3b8",
  },
  itemCard: {
    backgroundColor: "#1e293b",
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  itemCardCompleted: {
    borderColor: "#10b981",
  },
  itemTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  categoryTag: {
    backgroundColor: "#0f172a",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#334155",
  },
  categoryTagText: {
    fontSize: 10,
    color: "#38bdf8",
    fontWeight: "700",
  },
  timerBadgeActive: {
    backgroundColor: "#4c1d95",
    borderColor: "#a855f7",
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  timerBadgeText: {
    color: "#e9d5ff",
    fontSize: 11,
    fontWeight: "700",
  },
  pingBtn: {
    backgroundColor: "#0f172a",
    borderColor: "#334155",
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  pingBtnText: {
    color: "#cbd5e1",
    fontSize: 10,
    fontWeight: "600",
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#f8fafc",
    marginBottom: 10,
  },
  itemTitleCompleted: {
    color: "#4ade80",
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 11,
    color: "#94a3b8",
  },
  progressPercent: {
    fontSize: 12,
    fontWeight: "700",
    color: "#38bdf8",
  },
  progressBarBg: {
    height: 7,
    backgroundColor: "#0f172a",
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 14,
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 4,
  },
  itemActionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressAddBtn: {
    backgroundColor: "#0284c7",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  progressAddBtnDone: {
    backgroundColor: "#065f46",
  },
  progressAddBtnText: {
    color: "#f8fafc",
    fontSize: 12,
    fontWeight: "700",
  },
  crudBtns: {
    flexDirection: "row",
    gap: 8,
  },
  editBtn: {
    backgroundColor: "#334155",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  editBtnText: {
    color: "#f8fafc",
    fontSize: 12,
    fontWeight: "600",
  },
  deleteBtn: {
    backgroundColor: "#7f1d1d",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  deleteBtnText: {
    color: "#fecaca",
    fontSize: 12,
    fontWeight: "600",
  },
  emptyBox: {
    backgroundColor: "#1e293b",
    borderRadius: 14,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#f8fafc",
    marginBottom: 4,
  },
  emptyDesc: {
    fontSize: 12,
    color: "#94a3b8",
    textAlign: "center",
  },
});
