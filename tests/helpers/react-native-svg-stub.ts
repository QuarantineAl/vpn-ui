// Test-only stand-in for react-native-svg. The toolkit's barrel pulls in its
// icons (which need react-native-svg) even when we don't use them. Next drops
// that code when building; Vitest doesn't, so we give it this empty module.
const Empty = () => null;
export const Svg = Empty;
export const Path = Empty;
export const Circle = Empty;
export const Line = Empty;
export const Rect = Empty;
export const Polyline = Empty;
export const Polygon = Empty;
export const Ellipse = Empty;
export const G = Empty;
export default Empty;
