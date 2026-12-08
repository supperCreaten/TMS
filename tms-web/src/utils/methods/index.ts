import { useDispatch } from "react-redux";
import type { ClassValue } from "clsx";
import { clsx } from "clsx";
import dayjs from "dayjs";
import { MessagePlugin } from "tdesign-react";
import type { AppDispatch } from "@/interface";

/**
 * 类型安全的 Redux dispatch Hook。
 *
 * @returns 应用 store 的 dispatch 函数
 */
export const useAppDispatch: () => AppDispatch = useDispatch;

/**
 * 全局轻提示，默认主题为 error。
 *
 * @param msg 提示文案
 * @param type 消息类型
 * @returns 空文案时返回空串且不展示；有文案时弹出提示（无返回值）
 */
export const showMessage = (
  msg: string,
  type: "success" | "error" | "warning" | "info" = "error",
) => {
  const text = msg ?? "";
  if (!text) return text;
  if (type === "success") MessagePlugin.success(text);
  else if (type === "warning") MessagePlugin.warning(text);
  else if (type === "info") MessagePlugin.info(text);
  else MessagePlugin.error(text);
};

/**
 * 过滤 null、空字符串后的查询参数对象。
 *
 * @param data 原始键值对
 * @returns 仅保留有效值的参数对象
 */
export function getParams(data = {}) {
  const params: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(data)) {
    if (key !== undefined && val != null && val !== "") {
      params[key] = val;
    }
  }
  return params;
}

/**
 * 合并 className（基于 clsx）。
 *
 * @param inputs class 片段
 * @returns 合并后的 class 字符串
 */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

/**
 * 由生日字符串计算周岁。
 *
 * @param birthday 生日日期字符串
 * @returns 周岁年龄
 */
export const getBirthdayToAge = (birthday: string) => {
  const birthdayDate = birthday ?? 0;
  return dayjs().diff(birthdayDate, "year");
};

/**
 * 从输入事件取值并去除全部空白字符。
 *
 * @param event 带 target.value 的输入事件
 * @returns 去空格后的字符串
 */
export function getValueFromTrim(event: { target: { value: string } }) {
  return event.target.value.replace(/\s/g, "");
}

/**
 * @deprecated 拼写错误别名，请使用 getValueFromTrim。
 *
 * @param event 带 target.value 的输入事件
 * @returns 去空格后的字符串
 */
export const getValueFromTtim = getValueFromTrim;