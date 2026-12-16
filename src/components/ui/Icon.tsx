import Ionicons from "@expo/vector-icons/Ionicons";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

export function Icon({
  name,
  size = 20,
  color,
  style,
}: {
  name: IoniconsName;
  size?: number;
  color?: string;
  style?: object;
}) {
  return <Ionicons name={name} size={size} color={color as any} style={style} />;
}
