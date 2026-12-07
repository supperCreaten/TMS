import type { ReactNode } from "react";

type FormSectionBlockProps = {
  title: string;
  children?: ReactNode;
  variant?: string;
  className?: string;
};

/**
 * 表单分区标题块：展示分区标题并包裹表单子内容。
 *
 * @param props 分区标题、子内容与可选 className
 * @returns 分区标题与内容布局
 */
export default function FormSectionBlock({ title, children, className }: FormSectionBlockProps) {
  return (
    <div className={className ? `form-section-block ${className}` : "form-section-block"}>
      <div className="form-section-block__title">{title}</div>
      <div className="form-section-block__body">{children}</div>
    </div>
  );
}
