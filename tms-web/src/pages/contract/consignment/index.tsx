import { useMemo, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { Button, DatePicker, DateRangePicker, Select, Tag, type TableProps } from "tdesign-react"
import api from "@/api"
import BasicTable from "@/components/BasicTable"
import InputText from "@/components/InputText"
import SearchBox from "@/components/SearchBox"
import TableSection from "@/components/TableSection"
import type { BasicTableRef, FormConfig, SearchBoxRef } from "@/interface"
import type { ConsignmentRow } from "@/interface/contract/consignment"
import { getParams } from "@/utils/methods"
import { contractStatusType } from "./constants"

const statusLabelMap = Object.fromEntries(contractStatusType.map((item) => [item.value, item.label]))

const statusThemeMap: Record<string, "default" | "warning" | "success" | "primary" | "danger"> = {
  "0": "default",
  "1": "warning",
  "2": "success",
  "3": "primary",
  "4": "danger",
}

export default function consignmentContract() {
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<ConsignmentRow>>(null)
  const navigate = useNavigate()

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
        label: "合同状态",
        name: "contractStatus",
        component: <Select clearable placeholder="请选择合同状态" options={contractStatusType} />,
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

  const columns = useMemo<TableProps<ConsignmentRow>["columns"]>(
    () => [
      { colKey: "row-select", type: "multiple", width: 50, fixed: "left" },
      {
        title: "合同编号",
        colKey: "contractNo",
        width: 150,
        align: "center",
        ellipsis: true,
        cell: ({ row }) => (
          <Button
            theme="primary"
            variant="text"
            style={{ padding: 0 }}
            onClick={() => {
              navigate(`/contract/consignment/detail/?id=${row?.id}`)
            }}
          >
            {row.contractNo || "-"}
          </Button>
        ),
      },
      {
        title: "关联订单号",
        colKey: "orderNo",
        width: 150,
        align: "center",
        ellipsis: true,
        cell: ({ row }) =>
          row.orderNo ? (
            <Button
              theme="primary"
              variant="text"
              style={{ padding: 0 }}
              onClick={() => {
                if (row.orderId) {
                  navigate(`/order/detail/?orderId=${row.orderId}`)
                }
              }}
            >
              {row.orderNo}
            </Button>
          ) : (
            "-"
          ),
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
              {statusLabelMap[value] ?? value ?? "-"}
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
    ],
    [navigate],
  )

  const handleSearch = () => {
    tableRef.current?.refresh({ resetCurrent: true })
  }

  const buildSearchParams = () => {
    const raw = searchRef.current?.getFieldsValue(true) ?? {}
    const { contractTimeRange, ...rest } = raw as Record<string, unknown>
    const params = getParams(rest)
    if (Array.isArray(contractTimeRange) && contractTimeRange[0] && contractTimeRange[1]) {
      params.contractStartTimeBegin = contractTimeRange[0]
      params.contractStartTimeEnd = contractTimeRange[1]
    }
    return params
  }

  return (
    <TableSection>
      <TableSection.Header>
        <SearchBox ref={searchRef} formConfig={formConfig} formProps={{ labelWidth: 100 }} onSearch={handleSearch} />
      </TableSection.Header>
      <TableSection.Content>
        <BasicTable<ConsignmentRow>
          ref={tableRef}
          columns={columns}
          request={api.csgnContractPageQuery}
          searchParams={buildSearchParams}
          tableProps={{
            tableLayout: "fixed",
          }}
        />
      </TableSection.Content>
    </TableSection>
  )
}
