import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { DatePicker, DateRangePicker, Tag, type TableProps } from "tdesign-react"
import { csgnContractPageQuery } from "@/api/contract"
import BasicTable from "@/components/BasicTable"
import BasicTab from "@/components/BasicTab"
import InputText from "@/components/InputText"
import SearchBox from "@/components/SearchBox"
import TableLink from "@/components/TableLink"
import TableSection from "@/components/TableSection"
import type { BasicTableRef, FormConfig, SearchBoxRef } from "@/interface"
import type { ConsignmentRow } from "@/interface/contract/consignment"
import { getParams } from "@/utils/methods"
import {
  ContractStatus,
  CONTRACT_STATUS_TABS,
  ContractInfoContext,
  getContractStatusLabel,
} from "./constants"
import MoreActions from "@/components/MoreActions"
import ConsignmentDetail from "./detail"

const statusThemeMap: Record<string, "default" | "warning" | "success" | "primary" | "danger"> = {
  [ContractStatus.PendingBoth]: "warning",
  [ContractStatus.PendingA]: "warning",
  [ContractStatus.PendingB]: "warning",
  [ContractStatus.Signed]: "success",
  [ContractStatus.Changing]: "primary",
  [ContractStatus.Voided]: "danger",
}

function isSameTotalInfo(a: Record<string, string>, b: Record<string, string>) {
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  return keysA.every((key) => a[key] === b[key])
}

/**
 * 托运合同列表（查询与跳转）
 */
export default function consignmentContract() {
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<ConsignmentRow>>(null)
  const [totalInfo, setTotalInfo] = useState<Record<string, string>>({})
  const [activeTab, setActiveTab] = useState<string>("all")
  const skipStatusRefreshRef = useRef(true)
  const [contractInfo, setContractInfo] = useState<Partial<ConsignmentRow> & { open: boolean }>({
    id: "",
    open: false,
  })
  const navigate = useNavigate()

  /** 状态筛选变化后重查列表（跳过首屏，避免与表格 autoRequest 重复） */
  useEffect(() => {
    if (skipStatusRefreshRef.current) {
      skipStatusRefreshRef.current = false
      return
    }
    tableRef.current?.refresh({ resetCurrent: true })
  }, [activeTab])

  /**
   * 搜索区表单项配置
   *
   * @returns 查询表单字段列表
   */
  const formConfig = useMemo<FormConfig[]>(
    () => [
      {
        label: "合同编号",
        name: "contractNo",
        component: <InputText clearable placeholder="请输入合同编号" />,
      },
      {
        label: "合同名称",
        name: "contractName",
        component: <InputText clearable placeholder="请输入合同名称" />,
      },
      {
        label: "合同有效期",
        name: "contractTimeRange",
        component: (
          <DateRangePicker
            clearable
            placeholder={["开始日期", "结束日期"]}
            format="YYYY-MM-DD"
            valueType="YYYY-MM-DD"
          />
        ),
      },
      {
        label: "创建时间",
        name: "createTime",
        component: (
          <DatePicker
            clearable
            format="YYYY-MM-DD"
            valueType="YYYY-MM-DD"
            placeholder="请选择创建时间"
            className="w-full"
          />
        ),
      },
    ],
    [],
  )

  /**
   * 列表表格列配置
   *
   * @returns 表格 columns
   */
  const columns = useMemo<TableProps<ConsignmentRow>["columns"]>(
    () => [
      { colKey: "row-select", type: "multiple", width: 50, fixed: "left" },
      {
        title: "合同编号",
        colKey: "contractNo",
        width: 150,
        align: "center",
        ellipsis: true,
        cell: ({ row }) => {
          if (!row.contractNo) {
            return "-"
          }
          return (
            <TableLink
              onClick={() => {
                setContractInfo((pre) => ({ ...pre, id: row?.id, open: true }))
              }}
            >
              {row.contractNo}
            </TableLink>
          )
        },
      },
      {
        title: "关联订单号",
        colKey: "orderNo",
        width: 150,
        align: "center",
        ellipsis: true,
        cell: ({ row }) => {
          if (!row.orderNo) {
            return "-"
          }
          return (
            <TableLink
              onClick={() => {
                if (row.orderId) navigate(`/order/detail/?orderId=${row.orderId}`)
              }}
            >
              {row.orderNo}
            </TableLink>
          )
        },
      },
      { title: "合同名称", colKey: "contractName", width: 140, align: "center", ellipsis: true },
      {
        title: "合同状态",
        colKey: "contractStatus",
        width: 110,
        align: "center",
        cell: ({ row }) => {
          const value = row.contractStatus
          return (
            <Tag theme={statusThemeMap[value] ?? "default"} variant="light">
              {getContractStatusLabel(value)}
            </Tag>
          )
        },
      },
      { title: "甲方", colKey: "partyA", width: 140, align: "center", ellipsis: true },
      { title: "乙方", colKey: "partyB", width: 140, align: "center", ellipsis: true },
      { title: "合同金额", colKey: "contractAmount", width: 120, align: "center", ellipsis: true },
      {
        title: "合同开始时间",
        colKey: "contractStartTime",
        width: 120,
        align: "center",
      },
      {
        title: "合同结束时间",
        colKey: "contractEndTime",
        width: 120,
        align: "center",
        ellipsis: true,
      },
      { title: "创建人", colKey: "createBy", width: 100, align: "center", ellipsis: true },
      { title: "创建时间", colKey: "createTime", width: 170, align: "center", ellipsis: true },
      {
        title: "操作",
        colKey: "operation",
        width: 130,
        align: "center",
        fixed: "right",
        cell({ row }) {
          return (
            <MoreActions
              items={[
                {
                  key: "sign",
                  label: "签署",
                  visible:
                    row?.contractStatus === ContractStatus.PendingBoth ||
                    row?.contractStatus === ContractStatus.PendingA ||
                    row?.contractStatus === ContractStatus.PendingB,
                  onClick: () => {
                    navigate(`/contract/consignment/sign/?id=${row?.id}`)
                  },
                },
                {
                  key: "change",
                  label: "变更",
                },
              ]}
            />
          )
        },
      },
    ],
    [navigate],
  )

  const tabList = useMemo(
    () =>
      CONTRACT_STATUS_TABS.map((tab) => ({
        value: tab.value,
        label: `${tab.label} (${totalInfo[tab.value] || 0})`,
      })),
    [totalInfo],
  )

  const requestContractPage = useCallback(async (params: Record<string, unknown>) => {
    const data = await csgnContractPageQuery<ConsignmentRow>(params)
    const nextInfo = data?.totalInfo ?? {}
    setTotalInfo((prev) => (isSameTotalInfo(prev, nextInfo) ? prev : nextInfo))
    return data
  }, [])

  /**
   * 从搜索表单组装分页查询参数
   *
   * @returns 接口查询参数
   */
  const buildSearchParams = useCallback(() => {
    const raw = searchRef.current?.getFieldsValue(true) ?? {}
    const { contractTimeRange, ...rest } = raw as Record<string, unknown>
    const params = getParams(rest)
    if (Array.isArray(contractTimeRange) && contractTimeRange[0] && contractTimeRange[1]) {
      params.contractStartTimeBegin = contractTimeRange[0]
      params.contractStartTimeEnd = contractTimeRange[1]
    }
    params.contractStatus = ""
    if (activeTab !== "all") {
      params.contractStatus = activeTab
    }
    return params
  }, [activeTab])

  /**
   * 触发列表重新查询（重置到第一页）
   */
  const handleSearch = () => {
    tableRef.current?.refresh({ resetCurrent: true })
  }

  return (
    <TableSection>
      <TableSection.Header>
        <SearchBox ref={searchRef} formConfig={formConfig} formProps={{ labelWidth: 100 }} onSearch={handleSearch} />
      </TableSection.Header>
      <TableSection.Content>
        <TableSection.ToolbarLeft>
          <BasicTab
            value={activeTab}
            list={tabList}
            ariaLabel="合同状态筛选"
            onChange={(value) => setActiveTab(String(value))}
          />
        </TableSection.ToolbarLeft>
        <BasicTable<ConsignmentRow>
          ref={tableRef}
          columns={columns}
          request={requestContractPage}
          searchParams={buildSearchParams}
          tableProps={{
            tableLayout: "fixed",
          }}
        />
        <ContractInfoContext
          value={{ ...contractInfo, onClose: () => setContractInfo((pre) => ({ ...pre, open: false })) }}
        >
          {contractInfo.open && <ConsignmentDetail />}
        </ContractInfoContext>
      </TableSection.Content>
    </TableSection>
  )
}
