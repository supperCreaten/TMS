/**
 * 仅预构建入口链路必需依赖。
 * 重型库由静态分析按需发现，不在冷启动阶段通过 include 强制整包预构建。
 */
import * as fs from 'fs'

// 自动收集 tdesign 所有子路径
const collect = (pkg: string | string[]) => {
  const base = `node_modules/${pkg}`;
  const sub = pkg.includes("icons") ? "esm/components" : "es";
  const dir = `${base}/${sub}`;
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).map((f: string) => {
    const name = f.replace(/\.(js|jsx)$/, "");
    return pkg.includes("icons")
      ? `${pkg}/esm/components/${name}.js`
      : `${pkg}/es/${name}/index.js`;
  });
};
export const OPTIMIZE_DEPS_INCLUDE = [
  "react",
  "react-dom",
  "tdesign-react",
  "tdesign-icons-react",
  "react-dom/client",
  "react/jsx-runtime",
  "react-router-dom",
  "@reduxjs/toolkit",
  "react-redux",
  "axios",
  "dayjs",
  "immer",
  "clsx",
  ...collect("tdesign-react"),
  ...collect("tdesign-icons-react"),
];
