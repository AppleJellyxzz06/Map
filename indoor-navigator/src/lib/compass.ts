export function subscribeToCompass(onHeading: (degrees: number) => void): () => void {
  const handler = (event: DeviceOrientationEvent) => {
    const heading = (event as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading ?? (event.alpha == null ? null : 360 - event.alpha);
    if (heading != null) onHeading((heading + 360) % 360);
  };
  window.addEventListener("deviceorientation", handler, true);
  return () => window.removeEventListener("deviceorientation", handler, true);
}
