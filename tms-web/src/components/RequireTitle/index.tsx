/**
 * 表单项必填标题：在文案前渲染红色星号。
 *
 * @param props.title 标题文字
 * @returns 带必填标记的标题节点
 */
export default function RequireTitle(props: { title: string }) {
  const { title } = props
  return (
    <div className="before:mr-1 before:inline-block before:font-[SimSun,sans-serif] before:leading-none before:text-[#ff4d4f] before:content-['*']">
      {title}
    </div>
  )
}
