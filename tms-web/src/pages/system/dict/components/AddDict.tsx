import { useEffect, useMemo, useState } from "react"
import { Button, Form, Radio, Select } from "tdesign-react"
import { getDictDetail, updateDict, insertDict } from "@/api/dict"
import BasicDialog from "@/components/BasicDialog"
import BasicForm from "@/components/BasicForm"
import InputText from "@/components/InputText"
import type { AddDictProps, DictDetail, DictItem, FormConfig, FormFieldListOperation, FormFieldListRow } from "@/interface"
import { pickFormValues } from "@/utils/form"
import { showMessage } from "@/utils/methods"
import { DICT_STATUS_OPTIONS, asDictStatus } from "../constants"
import "./AddDict.css"

const { FormItem } = Form

const initialValues = {
  dictName: undefined as string | undefined,
  dictCode: undefined as string | undefined,
  status: "0",
  remark: "",
  items: [] as DictItem[],
}

/**
 * 详情里的字典项转成表单行，状态统一成字符串。
 *
 * @param items 接口字典项
 * @returns 表单字典项
 */
function mapItems(items?: DictItem[]) {
  return (items ?? []).map((item) => ({
    id: item.id,
    dictLabel: item.dictLabel ?? "",
    dictValue: item.dictValue ?? "",
    status: asDictStatus(item.status),
  }))
}

export type { AddDictProps } from "@/interface"

/**
 * FormList 的一行：名称、键值、状态同一行，删除在右侧。
 *
 * @param row FormList 行上下文
 * @param operation 行增删
 * @param index 行下标，首行补表头
 * @returns 字典项行
 */
function DictItemRow({
  row,
  operation,
  index,
}: {
  row: FormFieldListRow
  operation: FormFieldListOperation
  index: number
}) {
  return (
    <>
      {index === 0 ? (
        <div className="dict-items__head">
          <span>名称</span>
          <span>键值</span>
          <span>状态</span>
          <span>操作</span>
        </div>
      ) : null}
      <div className="dict-items__row">
        <FormItem name={[row.name, "id"]} className="dict-items__id">
          <InputText />
        </FormItem>
        <FormItem name={[row.name, "dictLabel"]} rules={[{ required: true, message: "请输入名称" }]}>
          <InputText clearable maxlength={50} placeholder="显示名称" />
        </FormItem>
        <FormItem name={[row.name, "dictValue"]} rules={[{ required: true, message: "请输入键值" }]}>
          <InputText clearable maxlength={50} placeholder="存储键值" />
        </FormItem>
        <FormItem name={[row.name, "status"]}>
          <Select options={DICT_STATUS_OPTIONS} />
        </FormItem>
        <Button theme="danger" variant="text" onClick={() => operation.remove(row.name)}>
          删除
        </Button>
      </div>
    </>
  )
}

/**
 * 字典新增 / 修改弹窗。字典项随主表一次提交，列表页不拉取明细。
 *
 * @param props 弹窗参数与 dictId
 * @returns 字典表单弹窗
 */
export default function AddDict(props: AddDictProps) {
  const { visible, title, dictId, onClose } = props
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const isEdit = Boolean(dictId)

  /**
   * 字典主表和字典项字段。字典项用动态行，避免再开一层表格请求。
   *
   * @returns BasicForm formConfig
   */
  const formConfig = useMemo<FormConfig[]>(
    () => [
      {
        label: "字典名称",
        name: "dictName",
        colProps: { span: 12 },
        rules: [{ required: true, message: "请输入字典名称" }],
        component: <InputText clearable maxlength={50} placeholder="请输入字典名称" />,
      },
      {
        label: "字典编码",
        name: "dictCode",
        colProps: { span: 12 },
        rules: [{ required: true, message: "请输入字典编码" }],
        component: <InputText clearable maxlength={50} placeholder="请输入字典编码" />,
      },
      {
        label: "状态",
        name: "status",
        colProps: { span: 12 },
        component: <Radio.Group options={DICT_STATUS_OPTIONS} />,
      },
      {
        label: "备注",
        name: "remark",
        colProps: { span: 12 },
        component: <InputText textarea maxlength={50} placeholder="备注" autosize={{ minRows: 2, maxRows: 4 }} />,
      },
      {
        label: "字典项",
        name: "items",
        colProps: { span: 12 },
        fieldList: {
          name: "items",
          showRemove: false,
          addText: "新增字典项",
          addPosition: "top",
          rowColProps: { className: "dict-item-line" },
          defaultRow: () => ({ dictLabel: "", dictValue: "", status: "0" }),
          renderRow: (row, operation, index) => <DictItemRow row={row} operation={operation} index={index} />,
        },
      },
    ],
    [],
  )

  useEffect(() => {
    if (!visible) return
    const init = async () => {
      setLoading(true)
      try {
        form.reset()
        form.setFieldsValue({ ...initialValues, items: [] })
        if (!isEdit || !dictId) return
        const data = (await getDictDetail(dictId)) as DictDetail
        form.setFieldsValue({
          ...pickFormValues(initialValues, data, { skip: ["items"] }),
          status: asDictStatus(data?.status),
          items: mapItems(data?.items),
        })
      } finally {
        setLoading(false)
      }
    }
    void init()
  }, [visible, dictId, isEdit, form])

  /**
   * 校验字典项后提交。空行丢掉，缺名称或键值时停在前端。
   */
  const handleSubmit = async () => {
    const validate = await form.validate()
    if (validate !== true) return
    const values = form.getFieldsValue(true) as {
      dictName?: string
      dictCode?: string
      status?: string
      remark?: string
      items?: DictItem[]
    }
    const items = (values.items ?? [])
      .filter((item) => item && (item.id != null || item.dictLabel || item.dictValue))
      .map((item) => ({
        id: item.id,
        dictLabel: item.dictLabel?.trim() ?? "",
        dictValue: item.dictValue?.trim() ?? "",
        status: asDictStatus(item.status),
      }))
    const invalid = items.find((item) => !item.dictLabel || !item.dictValue)
    if (invalid) {
      showMessage("请填写字典项名称和键值")
      return
    }
    const valuesSeen = new Set<string>()
    for (const item of items) {
      if (valuesSeen.has(item.dictValue)) {
        showMessage(`字典键值重复：${item.dictValue}`)
        return
      }
      valuesSeen.add(item.dictValue)
    }

    setSubmitting(true)
    try {
      const payload: Record<string, unknown> = {
        ...(isEdit && dictId ? { dictId } : {}),
        dictName: values.dictName?.trim(),
        dictCode: values.dictCode?.trim(),
        status: values.status ?? "0",
        remark: values.remark ?? "",
        items,
      }
      if (isEdit) {
        await updateDict(payload)
      } else {
        await insertDict(payload)
      }
      showMessage(`${title}成功`, "success")
      onClose(true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <BasicDialog
      visible={visible}
      header={title}
      width={820}
      confirmLoading={submitting}
      onClose={() => onClose()}
      onConfirm={() => void handleSubmit()}
    >
      <div className={loading ? "pointer-events-none opacity-60" : undefined}>
        <BasicForm form={form} formConfig={formConfig} labelWidth={90} gutter={[16, 0]} reserveErrorSpace />
      </div>
    </BasicDialog>
  )
}
