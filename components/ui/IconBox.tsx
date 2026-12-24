import { MaterialIcons, type MaterialIconName } from "@/components/ui/Icons";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { View } from "react-native";

type IconBoxProps = {
  name: MaterialIconName;
  color: string;
  size?: number;
};

export function IconBox({ name, color, size = 20 }: IconBoxProps) {
  const block = useSkeletonBlock();

  return (
    <View
      className="w-9 h-9 rounded-[10px] items-center justify-center"
      style={[{ backgroundColor: `${color}22` }, block]}
    >
      <MaterialIcons name={name} size={size} color={color} />
    </View>
  );
}
