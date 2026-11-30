// Only the two color properties exposed by the editor may reach HTML exports.
export function textColors(style?: string): {
  color?: string;
  backgroundColor?: string;
} {
  const result: { color?: string; backgroundColor?: string } = {};
  for (const declaration of (style ?? "").split(";")) {
    const [property, value] = declaration.split(":").map((part) => part.trim());
    if (!value || !/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))$/i.test(value))
      continue;
    if (property === "color") result.color = value;
    if (property === "background-color") result.backgroundColor = value;
  }
  return result;
}
