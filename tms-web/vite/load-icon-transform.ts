export async function loadIconTransform(isDev: boolean) {
  if (isDev) {
    return undefined;
  }

  const { cleanupSVG, parseColors, runSVGO, SVG } = await import("@iconify/tools");

  return (svg: string, collection: string) => {
    if (collection === "svg") {
      const svgObject = new SVG(svg);
      cleanupSVG(svgObject);
      runSVGO(svgObject);
      parseColors(svgObject, {
        defaultColor: "currentColor",
        callback: (attr, colorStr, color) => {
          if (color == null) {
            throw new Error(`Invalid color: "${colorStr}" in attribute ${attr}`);
          }
          return color;
        },
      });
      return svgObject.toString({ height: "1em", width: "1em" });
    }
    return svg;
  };
}
