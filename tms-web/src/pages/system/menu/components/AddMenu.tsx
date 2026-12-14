import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import { Form, InputNumber, Radio, Select } from "tdesign-react"
import { getMenus, getMenuDetail, updateMenu, insertMenu } from "@/api/menu"
import BasicDialog from "@/components/BasicDialog"
import LazyNameTreeSelect from "@/components/LazyNameTreeSelect"
import BasicForm from "@/components/BasicForm"
import { createIconList } from "@/icons"
import type { AddMenuProps, FormConfig, MenuDetail, MenuFormValues, MenuTreeNode } from "@/interface"
import { pickFormValues } from "@/utils/form"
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

const initialValues: MenuFormValues = {
  parentId: "0",
  parentName: "主类目",
  menuType: MENU_TYPE.DIRECTORY,
  icon: undefined,
  menuName: undefined,
  orderNum: 0,
  path: undefined,
  perms: undefined,
  btnKey: undefined,
  isFrame: "1",
  hidden: "0",
  keepAlive: "1",
  status: "0",
}

function toLazyMenuNodes(list: MenuTreeNode[] = []): MenuTreeNode[] {
  return markLazyChildren(list as Array<Record<string, unknown>>, { idKey: "menuId" }) as MenuTreeNode[]
}

/**
 * 上级菜单树懒加载根节点（打开弹窗不预拉，展开再请求子级）。
 */
const ROOT_PARENT_TREE: MenuTreeNode[] = [{ menuId: "0", menuName: "主类目", children: true }]

// function hideCol(hidden: boolean): FormConfig["colProps"] {
//   return hidden ? { span: 12, style: { display: "none" } } : { span: 12 }
// }

// function hideColHalf(hidden: boolean, span = 6): FormConfig["colProps"] {
//   return hidden ? { span, style: { display: "none" } } : { span }
// }

function mapDetailToForm(data?: MenuDetail): MenuFormValues {
  const next = pickFormValues(initialValues, {
    ...data,
    hidden: data?.visible ?? data?.hidden,
  })
  next.parentId = `${next.parentId ?? "0"}`
  next.parentName = data?.parentName || (next.parentId === "0" && "主类目") || ""
  next.isFrame = `${next.isFrame ?? "1"}`
  next.hidden = `${next.hidden ?? "0"}`
  next.status = `${next.status ?? "0"}`
  next.keepAlive = isCacheToKeepAlive(data?.isCache ?? data?.keepAlive)
  // 兼容旧数据：按钮标识为空时回退到 path
  if (next.menuType === MENU_TYPE.BUTTON) {
    next.btnKey = data?.btnKey || data?.path || ""
  }
  return next
}

function buildSubmitPayload(values?: MenuFormValues, menuId?: string) {
  const menuType = values?.menuType ?? MENU_TYPE.DIRECTORY
  const isMenuLike = menuType === MENU_TYPE.MENU || menuType === MENU_TYPE.PAGE
  const keepAlive = isMenuLike ? (values?.keepAlive ?? "1") : "0"
  const btnKey = menuType === MENU_TYPE.BUTTON ? `${values?.btnKey ?? ""}`.trim() : undefined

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
    path: menuType === MENU_TYPE.BUTTON ? btnKey || "" : (values?.path ?? ""),
    ...(menuType === MENU_TYPE.BUTTON ? { btnKey } : {}),
  }
}

export type { AddMenuProps } from "@/interface"

function ParentMenuField({
  form,
  loadMenuChildren,
  value,
  onChange,
}: {
  form: ReturnType<typeof Form.useForm>[0]
  loadMenuChildren: (parentId: string | number) => Promise<MenuTreeNode[]>
  value?: string
  onChange?: (name: string) => void
}) {
  return (
    <LazyNameTreeSelect
      value={value}
      onChange={onChange}
      onNodeId={(id) => form.setFieldsValue({ parentId: id })}
      data={ROOT_PARENT_TREE as never}
      idKey="menuId"
      nameKey="menuName"
      loadChildren={loadMenuChildren}
      placeholder="请选择上级菜单"
    />
  )
}

function MenuIconSelect() {
  const [options, setOptions] = useState<Array<{ label: ReactNode; value: string }>>([])

  useEffect(() => {
    let cancelled = false
    void createIconList().then((list) => {
      if (cancelled) return
      setOptions(list.map((item) => ({ label: item.label, value: item.value })))
    })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <Select
      clearable
      filterable
      placeholder="请选择图标"
      options={options}
      scroll={SELECT_SCROLL}
      popupProps={{ overlayInnerStyle: { maxHeight: 280 } }}
    />
  )
}

/**
 * 菜单新增 / 修改弹窗（共用）。
 *
 * @param props 弹窗参数、menuId 与父级名称
 * @returns 菜单表单弹窗 JSX
 */
export default function AddMenu(props: AddMenuProps) {
  const { visible, title, menuId, parentName, onClose } = props
  const [form] = Form.useForm()
  const menuType = (Form.useWatch("menuType", form) as string | undefined) ?? ""
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const isEdit = title === "修改菜单"

  /**
   * 懒加载指定父节点的子菜单。
   *
   * @param parentId 父菜单 ID
   * @returns 子菜单树节点
   */
  const loadMenuChildren = useCallback(async (parentId: string | number) => {
    const data = await getMenus({ lazy: true, parentId })
    return toLazyMenuNodes(Array.isArray(data) ? (data as MenuTreeNode[]) : [])
  }, [])

  /**
   * 固定字段组件引用，避免 menuType 切换时整表 remount。
   */
  const parentField = useMemo(
    () => <ParentMenuField form={form} loadMenuChildren={loadMenuChildren} />,
    [form, loadMenuChildren],
  )
  const menuTypeField = useMemo(() => <Radio.Group options={MENU_TYPE_OPTIONS} />, [])
  const iconField = useMemo(() => <MenuIconSelect />, [])
  const menuNameField = useMemo(() => <InputText clearable placeholder="请输入菜单名称" />, [])
  const orderNumField = useMemo(() => <InputNumber min={0} theme="normal" placeholder="排序" className="w-full" />, [])
  const frameField = useMemo(() => <Radio.Group options={FRAME_OPTIONS} />, [])
  const pathField = useMemo(() => <InputText clearable placeholder="如 user；外链填完整 URL；页面如 create" />, [])
  const btnKeyField = useMemo(() => <InputText clearable placeholder="如 add、edit、export、list" />, [])
  const keepAliveField = useMemo(() => <Radio.Group options={KEEP_ALIVE_OPTIONS} />, [])
  const hasPermField = useMemo(() => <Radio.Group options={FRAME_OPTIONS} />, [])
  const visibleField = useMemo(() => <Radio.Group options={VISIBLE_OPTIONS} />, [])
  const statusField = useMemo(() => <Radio.Group options={STATUS_OPTIONS} />, [])

  /**
   * 按菜单类型动态显隐的表单配置。
   *
   * @returns BasicForm formConfig
   */
  const formConfig = useMemo((): FormConfig[] => {
    const fileList: FormConfig[] = [
      {
        label: "上级菜单",
        name: "parentName",
        colProps: { span: 12 },
        rules: [{ required: true, message: "请选择上级菜单" }],
        component: parentField,
      },
      {
        label: "菜单类型",
        name: "menuType",
        colProps: { span: 12 },
        component: menuTypeField,
      },
    ]
    if (shouldShowIcon(menuType)) {
      fileList.push({
        label: "菜单图标",
        name: "icon",
        colProps: { span: 12 },
        rules: [
          {
            validator: (val: unknown) => {
              if (form.getFieldValue("menuType") !== MENU_TYPE.DIRECTORY) return true
              if (val == null || val === "") {
                return { result: false, message: "请选择菜单图标", type: "error" as const }
              }
              return true
            },
          },
        ],
        component: iconField,
      })
    }
    fileList.push({
      label: "菜单名称",
      name: "menuName",
      colProps: { span: 6 },
      rules: [{ required: true, message: "请输入菜单名称" }],
      component: menuNameField,
    })
    fileList.push({
      label: "显示排序",
      name: "orderNum",
      colProps: { span: 6 },
      rules: [
        {
          validator: (val: unknown) => {
            if (form.getFieldValue("menuType") === MENU_TYPE.PAGE) return true
            if (val == null || val === "") {
              return { result: false, message: "请输入显示排序", type: "error" as const }
            }
            return true
          },
        },
      ],
      component: orderNumField,
    })
    if (shouldShowFrameFields(menuType)) {
      fileList.push({
        label: "是否外链",
        name: "isFrame",
        colProps: { span: 6 },
        component: frameField,
      })
    }
    if (shouldShowMenuDetailFields(menuType)) {
      fileList.push(
        {
          label: "路由地址",
          name: "path",
          colProps: { span: 6 },
          rules: [{ required: true, message: "请输入路由地址" }],
          component: pathField,
        },
        {
          label: "是否缓存",
          name: "keepAlive",
          colProps: { span: 6 },
          component: keepAliveField,
        },
      )
    }
    if (menuType === MENU_TYPE.BUTTON) {
      fileList.push({
        label: "按钮标识",
        name: "btnKey",
        colProps: { span: 12 },
        rules: [{ required: true, message: "请输入按钮标识" }],
        component: btnKeyField,
      })
    }
    if (menuType === MENU_TYPE.PAGE) {
      fileList.push({
        label: "页面权限",
        name: "hidden",
        colProps: { span: 6 },
        rules: [{ required: true, message: "请选择页面权限" }],
        component: hasPermField,
      })
    }
    if (menuType !== MENU_TYPE.BUTTON) {
      fileList.push({
        label: "显示状态",
        name: "hidden",
        colProps: { span: 6 },
        component: visibleField,
      })
    }
    fileList.push({
      label: "菜单状态",
      name: "status",
      colProps: { span: menuType === MENU_TYPE.BUTTON ? 12 : 6 },
      component: statusField,
    })
    return fileList
  }, [
    form,
    menuType,
    parentField,
    menuTypeField,
    iconField,
    menuNameField,
    orderNumField,
    frameField,
    pathField,
    btnKeyField,
    keepAliveField,
    visibleField,
    statusField,
  ])

  useEffect(() => {
    if (!visible) return
    const init = async () => {
      setLoading(true)
      try {
        if (menuId && title === "新增菜单") {
          form.setFieldsValue({ parentId: `${menuId}`, parentName: parentName ?? "" })
          return
        }
        if (!isEdit || !menuId) return
        const data = await getMenuDetail({ menuId })
        form.setFieldsValue(mapDetailToForm(data ?? {}))
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [visible, menuId, parentName, title, isEdit, form])

  /**
   * 校验并提交菜单新增或更新。
   */
  const handleSubmit = async () => {
    const validate = await form.validate()
    if (validate !== true) return
    setSubmitting(true)
    try {
      const values = form.getFieldsValue(true) as MenuFormValues
      const payload = buildSubmitPayload(values, isEdit ? menuId : undefined)
      if (isEdit) {
        await updateMenu(payload)
      } else {
        await insertMenu(payload)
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
