import { useCallback, useEffect, useMemo, useState } from "react"
import { Form, InputNumber, Radio, Select } from "tdesign-react"
import api from "@/api"
import BasicDialog from "@/components/BasicDialog"
import LazyNameTreeSelect from "@/components/LazyNameTreeSelect"
import BasicForm from "@/components/BasicForm"
import { createIconList } from "@/icons"
import type { AddMenuProps, FormConfig, MenuDetail, MenuFormValues, MenuTreeNode } from "@/interface"
import { showMessage } from "@/utils/methods"
import { markLazyChildren } from "@/utils/tree/lazy"
import {
  FRAME_OPTIONS,
  KEEP_ALIVE_OPTIONS,
  MENU_TYPE_OPTIONS,
  STATUS_OPTIONS,
  VISIBLE_OPTIONS,
  isCacheToKeepAlive,
  keepAliveToIsCache,
  shouldShowFrameFields,
  shouldShowIcon,
  shouldShowMenuDetailFields,
} from "../constants"
import { MENU_TYPE } from "@/constants/menu"
import InputText from "@/components/InputText"

export type { MenuTreeNode } from "@/interface"

const SELECT_SCROLL = { type: "virtual" as const }

const ICON_OPTIONS = createIconList().map((item) => ({
  label: item.label,
  value: item.value,
}))

const initialValues: MenuFormValues = {
  menuType: MENU_TYPE.DIRECTORY,
  isFrame: "1",
  hidden: "0",
  keepAlive: "1",
  status: "0",
  orderNum: 0,
  parentId: "0",
  parentName: "主类目",
}

function asOptionValue(value?: string | number, fallback = "0") {
  return value == null || value === "" ? fallback : `${value}`
}

function toLazyMenuNodes(list: MenuTreeNode[] = []): MenuTreeNode[] {
  return markLazyChildren(list as Array<Record<string, unknown>>, { idKey: "menuId" }) as MenuTreeNode[]
}

/** 打开弹窗不预拉列表。根节点标记为可展开，展开时才请求子级。 */
const ROOT_PARENT_TREE: MenuTreeNode[] = [{ menuId: "0", menuName: "主类目", children: true }]

function mapDetailToForm(data?: MenuDetail): MenuFormValues {
  const parentId = data?.parentId != null && data.parentId !== "" ? String(data.parentId) : "0"
  return {
    parentId,
    parentName: data?.parentName || (parentId === "0" ? "主类目" : ""),
    menuType: data?.menuType ?? "",
    icon: data?.icon || undefined,
    menuName: data?.menuName,
    orderNum: data?.orderNum ?? 0,
    path: data?.path || undefined,
    perms: data?.perms || undefined,
    isFrame: asOptionValue(data?.isFrame, "1"),
    hidden: asOptionValue(data?.visible ?? data?.hidden, "0"),
    status: asOptionValue(data?.status, "0"),
    keepAlive: isCacheToKeepAlive(data?.isCache ?? data?.keepAlive),
  }
}

function buildSubmitPayload(values?: MenuFormValues, menuId?: string) {
  const menuType = values?.menuType ?? MENU_TYPE.DIRECTORY
  const isMenuLike = menuType === MENU_TYPE.MENU || menuType === MENU_TYPE.PAGE
  const keepAlive = isMenuLike ? (values?.keepAlive ?? "1") : "0"

  return {
    ...(menuId ? { menuId } : {}),
    menuName: values?.menuName,
    menuType,
    parentId: values?.parentId ?? "0",
    parentName: values?.parentName ?? "主类目",
    icon: values?.icon,
    orderNum: values?.orderNum ?? 0,
    status: values?.status ?? "0",
    visible: values?.hidden ?? "0",
    isCache: keepAliveToIsCache(keepAlive),
    isFrame: values?.isFrame ?? "1",
    path: values?.path ?? ""
  }
}

export type { AddMenuProps } from "@/interface"

export default function AddMenu(props: AddMenuProps) {
  const { visible, title, menuId, parentName, onClose } = props
  const [form] = Form.useForm()
  const menuType = (Form.useWatch("menuType", form) as string | undefined) ?? ''
  const parentId = Form.useWatch("parentId", form) as string | undefined
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const isEdit = title === "修改菜单"

  const loadMenuChildren = useCallback(async (parentId: string | number) => {
    const data = await api.getMenus({ lazy: true, parentId })
    return toLazyMenuNodes(Array.isArray(data) ? (data as MenuTreeNode[]) : [])
  }, [])

  const formConfig = useMemo((): FormConfig[] => {
    const fields: FormConfig[] = [
      {
        label: "上级菜单",
        name: "parentName",
        colProps: { span: 12 },
        rules: [{ required: true, message: "请选择上级菜单" }],
        component: (
          <LazyNameTreeSelect
            nodeId={parentId}
            onNodeId={(id) => form.setFieldsValue({ parentId: id })}
            data={ROOT_PARENT_TREE as never}
            idKey="menuId"
            nameKey="menuName"
            loadChildren={loadMenuChildren}
            placeholder="请选择上级菜单"
          />
        ),
      },
      {
        label: "菜单类型",
        name: "menuType",
        colProps: { span: 12 },
        component: <Radio.Group options={MENU_TYPE_OPTIONS} />,
      },
    ]

    if (shouldShowIcon(menuType)) {
      fields.push({
        label: "菜单图标",
        name: "icon",
        colProps: { span: 12 },
        rules: menuType === MENU_TYPE.DIRECTORY ? [{ required: true, message: "请选择菜单图标" }] : undefined,
        component: (
          <Select
            clearable
            filterable
            placeholder="请选择图标"
            options={ICON_OPTIONS}
            scroll={SELECT_SCROLL}
            popupProps={{ overlayInnerStyle: { maxHeight: 280 } }}
          />
        ),
      })
    }

    fields.push({
      label: "菜单名称",
      name: "menuName",
      colProps: { span: 6 },
      rules: [{ required: true, message: "请输入菜单名称" }],
      component: <InputText clearable placeholder="请输入菜单名称" />,
    })

    if (menuType !== MENU_TYPE.PAGE) {
      fields.push({
        label: "显示排序",
        name: "orderNum",
        colProps: { span: 6 },
        rules: [{ required: true, message: "请输入显示排序" }],
        component: <InputNumber min={0} theme="normal" placeholder="排序" className="w-full" />,
      })
    }

    if (shouldShowFrameFields(menuType)) {
      fields.push({
        label: "是否外链",
        name: "isFrame",
        colProps: { span: 6 },
        component: <Radio.Group options={FRAME_OPTIONS} />,
      })
    }
    fields.push({
      label: "路由地址",
      name: "path",
      colProps: { span: 6 },
      rules: [{ required: true, message: "请输入路由地址" }],
      component: (
        <InputText
          clearable
          placeholder={menuType === MENU_TYPE.PAGE ? "如 create，对应 /order/create" : "如 user；外链填完整 URL"}
        />
      ),
    })
    if (shouldShowMenuDetailFields(menuType)) {
      fields.push({
        label: "是否缓存",
        name: "keepAlive",
        colProps: { span: 6 },
        component: <Radio.Group options={KEEP_ALIVE_OPTIONS} />,
      })
    }

    if (menuType !== MENU_TYPE.BUTTON) {
      fields.push({
        label: "显示状态",
        name: "hidden",
        colProps: { span: 6 },
        component: <Radio.Group options={VISIBLE_OPTIONS} />,
      })
    }

    fields.push({
      label: "菜单状态",
      name: "status",
      colProps: { span: menuType === MENU_TYPE.BUTTON ? 12 : 6 },
      component: <Radio.Group options={STATUS_OPTIONS} />,
    })

    return fields
  }, [form, loadMenuChildren, menuType, parentId])

  useEffect(() => {
    if (!visible) return
    const init = async () => {
      setLoading(true)
      try {
        if (menuId && title === "新增菜单") {
          form.setFieldsValue({ parentId: String(menuId), parentName: parentName || "" })
          return
        }
        if (!isEdit || !menuId) return
        const data = await api.getMenuDetail({ menuId })
        form.setFieldsValue(mapDetailToForm(data || {}))
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [visible, menuId, parentName, title, isEdit, form])

  const handleSubmit = async () => {
    const validate = await form.validate()
    if (validate !== true) return
    setSubmitting(true)
    try {
      const values = form.getFieldsValue(true) as MenuFormValues
      const payload = buildSubmitPayload(values, isEdit ? menuId : undefined)
      if (isEdit) {
        await api.updateMenu(payload)
      } else {
        await api.insertMenu(payload)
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
      width={760}
      confirmLoading={submitting}
      onClose={() => onClose()}
      onConfirm={() => void handleSubmit()}
    >
      <div className={loading ? "pointer-events-none opacity-60" : undefined}>
        <BasicForm
          form={form}
          initialData={initialValues}
          formConfig={formConfig}
          labelWidth={100}
          gutter={[24, 0]}
          reserveErrorSpace
          statusIcon={false}
        />
      </div>
    </BasicDialog>
  )
}
