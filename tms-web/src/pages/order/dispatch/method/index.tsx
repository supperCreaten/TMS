import BasicDialog from "@/components/BasicDialog"
import { cn } from "@/utils/methods"
import { useCallback, useEffect, useState } from "react"
import { MessagePlugin, Radio } from "tdesign-react"
import { LoudspeakerIcon, UserIcon } from "tdesign-icons-react"
import { SCHEDULING_METHOD, type SchedulingMethod } from "../constants"
import "./index.css"

type DispatchMethodProps = {
  visible: boolean
  onCancel: () => void
  onConfirm: (schedulingMethod: SchedulingMethod) => void
}

/**
 * 调度第一步：选择指派或社会抢单
 *
 * @param props 弹窗显隐与确认回调
 */
export default function DispatchMethod(props: DispatchMethodProps) {
  const { visible, onCancel, onConfirm } = props
  const [schedulingMethod, setSchedulingMethod] = useState<SchedulingMethod | "">("")

  useEffect(() => {
    if (visible) setSchedulingMethod("")
  }, [visible])

  /**
   * 确认所选调度方式并进入下一步
   */

  const handleConfirm = useCallback(() => {
    if (!schedulingMethod) {
      MessagePlugin.warning("请选择调度方式")
      return
    }
    onConfirm(schedulingMethod)
  }, [onConfirm, schedulingMethod])

  return (
    <BasicDialog
      width={520}
      visible={visible}
      header="选择调度方式"
      confirmText="下一步"
      onConfirm={handleConfirm}
      onClose={onCancel}
    >
      <div className="dispatch-method">
        <div className="dispatch-method__hint">请为该货源选择调度方式，选择后将进入对应配置流程。</div>
        <Radio.Group
          className="dispatch-method__group"
          value={schedulingMethod}
          onChange={(val) => setSchedulingMethod(val as SchedulingMethod)}
        >
          <div
            className={cn(
              "dispatch-method__card",
              schedulingMethod === SCHEDULING_METHOD.assign && "dispatch-method__card--active",
            )}
            onClick={() => setSchedulingMethod(SCHEDULING_METHOD.assign)}
          >
            <Radio className="mr-0" value={SCHEDULING_METHOD.assign} />
            <div className="dispatch-method__icon dispatch-method__icon--user">
              <UserIcon size={20} />
            </div>
            <div className="dispatch-method__content">
              <div className="dispatch-method__title">指派本公司车辆</div>
              <div className="dispatch-method__desc">选择空闲车辆，默认带出绑定司机</div>
            </div>
          </div>
          <div
            className={cn(
              "dispatch-method__card",
              schedulingMethod === SCHEDULING_METHOD.grab && "dispatch-method__card--active",
            )}
            onClick={() => setSchedulingMethod(SCHEDULING_METHOD.grab)}
          >
            <Radio className="mr-0" value={SCHEDULING_METHOD.grab} />
            <div className="dispatch-method__icon dispatch-method__icon--loud">
              <LoudspeakerIcon size={20} />
            </div>
            <div className="dispatch-method__content">
              <div className="dispatch-method__title">发布社会抢单</div>
              <div className="dispatch-method__desc">发布到货源大厅，由社会司机抢单</div>
            </div>
          </div>
        </Radio.Group>
      </div>
    </BasicDialog>
  )
}
