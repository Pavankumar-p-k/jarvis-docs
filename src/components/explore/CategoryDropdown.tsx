import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";

// Mirrors web CategoryDropdown: ghost button (overline label + bold value +
// chevron) opening a bottom-sheet list with checkmark on the selected item.
export function CategoryDropdown({
  label,
  categories,
  value,
  onChange,
}: {
  label: string;
  categories: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const { theme } = useAuth();
  const [open, setOpen] = useState(false);
  const items = ["All", ...categories];

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} filter`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        style={({ pressed }) => [
          styles.button,
          { borderColor: theme.line },
          pressed && { opacity: 0.7 },
        ]}
      >
        <View style={styles.buttonLeft}>
          <Text style={[styles.overline, { color: theme.faint }]}>{label}</Text>
          <Text style={[styles.value, { color: theme.ink }]} numberOfLines={1}>
            {value}
          </Text>
        </View>
        <Icon
          name={open ? "chevron-up-outline" : "chevron-down-outline"}
          size={16}
          color={theme.faint}
        />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: theme.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
              {items.map((item) => {
                const selected = value === item;
                return (
                  <Pressable
                    key={item}
                    accessibilityRole="button"
                    onPress={() => {
                      onChange(item);
                      setOpen(false);
                    }}
                    style={[
                      styles.item,
                      selected && { backgroundColor: theme.ink },
                    ]}
                  >
                    <Text
                      style={[
                        styles.itemText,
                        { color: selected ? theme.paper : theme.muted },
                      ]}
                      numberOfLines={1}
                    >
                      {item === "All" ? `All ${label.toLowerCase()}s` : item}
                    </Text>
                    {selected ? (
                      <Icon name="checkmark-outline" size={16} color={theme.paper} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable
              accessibilityRole="button"
              onPress={() => setOpen(false)}
              style={[styles.cancelBtn, { borderColor: theme.line }]}
            >
              <Text style={[styles.cancelText, { color: theme.ink }]}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
  },
  buttonLeft: {
    alignItems: "center",
    flexDirection: "row",
    flex: 1,
    gap: spacing.sm,
  },
  overline: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  value: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
  },
  backdrop: {
    backgroundColor: "rgba(0,0,0,0.6)",
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: 420,
    padding: spacing.sm,
    paddingBottom: spacing.xl,
  },
  list: {
    flexGrow: 0,
  },
  item: {
    alignItems: "center",
    borderRadius: radius.md,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  itemText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
  },
  cancelBtn: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    marginTop: spacing.sm,
    paddingVertical: 12,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
