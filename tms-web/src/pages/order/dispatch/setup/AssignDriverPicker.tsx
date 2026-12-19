import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Button, Input, MessagePlugin, Pagination, Select, Tag } from "tdesign-react"
import { SearchIcon, RefreshIcon } from "tdesign-icons-react"
import BasicDialog from "@/components/BasicDialog"
import { vehiclePageQuery } from "@/api/vehicle"
import useDict, { getDictLabel } from "@/hooks/use-dict"
import type { VehicleRow } from "@/interface"
import type { DispatchCargoRow } from "../constants"
import { clearTripPatch, patchFromVehicleRow } from "./vehicleCascade"

const VEHICLE_TYPE_DICT = "tms_vehicle_type"
const VEHICLE_LENGTH_DICT = "tms_vehicle_length"

const ASSIGNABLE_VEHICLE_QUERY = {
  status: "0",
  assignableOnly: true,
} as const

type AssignDriverPickerProps = {
  rowId: string | number
  row: DispatchCargoRow
  driverLocked?: boolean
  sharedTip?: string
  /** 已被其他货物行占用的车辆 */
  takenVehicleIds?: Set<string>
  /** 已被其他货物行占用的司机 */
  takenDriverIds?: Set<string>
  onCommit: (rowId: string | number, patch: Partial<DispatchCargoRow>) => void
}

/**
 * 提交车辆行；缺绑定司机时提示
 *
 * @param vehicle 车辆
 * @param onPick 成功回调
 */
function commitVehicle(vehicle: VehicleRow | undefined, onPick: (patch?: Partial<DispatchCargoRow>) => void) {
  if (!vehicle) {
    onPick(undefined)
    return
  }
  const patch = patchFromVehicleRow(vehicle)
  if (!patch) {
    MessagePlugin.warning("该车辆未绑定可用司机")
    return
  }
  onPick(patch)
}

/**
 * 指派选司机：筛选弹层 + 详情卡片 + 底部分页，提交 driverId + vehicleId
 *
 * @param props 行数据与提交回调
 */
export default memo(function AssignDriverPicker(props: AssignDriverPickerProps) {
  const { rowId, row, driverLocked, sharedTip, takenVehicleIds, takenDriverIds, onCommit } = props
  const onCommitRef = useRef(onCommit)
  onCommitRef.current = onCommit

  const dict = useDict([VEHICLE_TYPE_DICT, VEHICLE_LENGTH_DICT])
  const typeDict = dict[VEHICLE_TYPE_DICT]
  const lengthDict = dict[VEHICLE_LENGTH_DICT]

  const [visible, setVisible] = useState(false)
  const [keyword, setKeyword] = useState("")
  const [vehicleType, setVehicleType] = useState<string | undefined>()
  const [vehicleLength, setVehicleLength] = useState<string | undefined>()
  const [typeOptions, setTypeOptions] = useState<Array<{ label: string; value: string }>>([])
  const [lengthOptions, setLengthOptions] = useState<Array<{ label: string; value: string }>>([])
  const [rows, setRows] = useState<VehicleRow[]>([])
  const [total, setTotal] = useState(0)
  const [pageNum, setPageNum] = useState(1)
  const [loading, setLoading] = useState(false)
  const pageSize = 8
  const requestIdRef = useRef(0)

  const summary =
    row.driverName && row.plateNo
      ? `${row.driverName} · ${row.plateNo}`
      : row.driverName || row.plateNo || "选择本趟司机"

  const labelType = useCallback(
    (value?: string) => getDictLabel(typeDict, value, value || "-"),
    [typeDict],
  )
  const labelLength = useCallback(
    (value?: string) => getDictLabel(lengthDict, value, value || "-"),
    [lengthDict],
  )

  const handlePick = useCallback(
    (patch?: Partial<DispatchCargoRow>) => {
      onCommitRef.current(rowId, patch ?? clearTripPatch())
    },
    [rowId],
  )

  const loadPage = useCallback(
    async (nextPage: number, filters?: { keyword?: string; vehicleType?: string; vehicleLength?: string }) => {
      const requestId = ++requestIdRef.current
      setLoading(true)
      try {
        const page = await vehiclePageQuery<VehicleRow>({
          pageNum: nextPage,
          pageSize,
          ...ASSIGNABLE_VEHICLE_QUERY,
          keyword: filters?.keyword?.trim() || undefined,
          vehicleType: filters?.vehicleType || undefined,
          vehicleLength: filters?.vehicleLength || undefined,
        })
        if (requestId !== requestIdRef.current) return
        setRows(page?.rows ?? [])
        setTotal(page?.total ?? 0)
        setPageNum(nextPage)
      } finally {
        if (requestId === requestIdRef.current) setLoading(false)
      }
    },
    [],
  )

  const currentFilters = useMemo(
    () => ({ keyword, vehicleType, vehicleLength }),
    [keyword, vehicleType, vehicleLength],
  )

  const handleSearch = useCallback(() => {
    void loadPage(1, currentFilters)
  }, [currentFilters, loadPage])

  const handleReset = useCallback(() => {
    setKeyword("")
    setVehicleType(undefined)
    setVehicleLength(undefined)
    void loadPage(1, {})
  }, [loadPage])

  const loadFilterOptions = useCallback(async () => {
    const page = await vehiclePageQuery<VehicleRow>({
      pageNum: 1,
      pageSize: 200,
      ...ASSIGNABLE_VEHICLE_QUERY,
    }).catch(() => ({ rows: [] as VehicleRow[], total: 0 }))
    const types = [...new Set((page?.rows ?? []).map((item) => `${item?.vehicleType ?? ""}`.trim()).filter(Boolean))]
    setTypeOptions(
      types
        .sort((a, b) => a.localeCompare(b, "zh-CN"))
        .map((value) => ({ label: getDictLabel(typeDict, value, value), value })),
    )
  }, [typeDict])

  useEffect(() => {
    if (!visible) return
    setKeyword("")
    setVehicleType(undefined)
    setVehicleLength(undefined)
    void loadFilterOptions()
    void loadPage(1, {})
  }, [visible, loadFilterOptions, loadPage])

  useEffect(() => {
    if (!visible || !vehicleType) {
      setLengthOptions([])
      return
    }
    void vehiclePageQuery<VehicleRow>({
      pageNum: 1,
      pageSize: 200,
      ...ASSIGNABLE_VEHICLE_QUERY,
      vehicleType,
    })
      .then((page) => {
        const lengths = [
          ...new Set((page?.rows ?? []).map((item) => `${item?.vehicleLength ?? ""}`.trim()).filter(Boolean)),
        ]
        setLengthOptions(
          lengths
            .sort((a, b) => a.localeCompare(b, "zh-CN"))
            .map((value) => ({ label: getDictLabel(lengthDict, value, value), value })),
        )
      })
      .catch(() => setLengthOptions([]))
  }, [lengthDict, vehicleType, visible])

  return (
    <div className="dispatch-setup__assign-cell">
      <div className="dispatch-setup__card-trigger">
        <Button
          variant="outline"
          disabled={driverLocked}
          block
          loading={loading && visible}
          onClick={() => setVisible(true)}
        >
          {summary}
        </Button>
        {row.driverId != null && row.driverId !== "" ? (
          <Button variant="text" theme="default" disabled={driverLocked} onClick={() => handlePick(undefined)}>
            清除
          </Button>
        ) : null}
      </div>

      {row.driverId != null && row.driverId !== "" && row.plateNo ? (
        <div className="dispatch-setup__assign-meta">
          已绑：{row.driverName || "-"} / {row.plateNo}
          {row.vehicleType || row.vehicleLength
            ? ` / ${labelType(row.vehicleType)}·${labelLength(row.vehicleLength)}`
            : ""}
        </div>
      ) : null}
      {sharedTip ? <div className="dispatch-setup__share-tip">{sharedTip}</div> : null}

      <BasicDialog
        visible={visible}
        header="选择本趟司机"
        width={880}
        footer={false}
        dialogClassName="dispatch-setup__driver-dialog"
        onClose={() => setVisible(false)}
      >
        <div className="dispatch-setup__filter-panel">
          <div className="dispatch-setup__filter-row">
            <label className="dispatch-setup__filter-item dispatch-setup__filter-item--grow">
              <span className="dispatch-setup__filter-label">关键词</span>
              <Input
                clearable
                value={keyword}
                placeholder="司机姓名 / 车牌号 / 手机号"
                prefixIcon={<SearchIcon />}
                onChange={(value) => setKeyword(`${value ?? ""}`)}
                onEnter={handleSearch}
              />
            </label>
            <label className="dispatch-setup__filter-item">
              <span className="dispatch-setup__filter-label">车辆类型</span>
              <Select
                clearable
                filterable
                options={typeOptions}
                value={vehicleType}
                placeholder="全部车型"
                popupProps={{ overlayInnerStyle: { width: 200 } }}
                onChange={(value) => {
                  const next = value == null || value === "" ? undefined : `${value}`
                  setVehicleType(next)
                  setVehicleLength(undefined)
                }}
              />
            </label>
            <label className="dispatch-setup__filter-item">
              <span className="dispatch-setup__filter-label">车辆长度</span>
              <Select
                clearable
                filterable
                disabled={!vehicleType}
                options={lengthOptions}
                value={vehicleLength}
                placeholder={vehicleType ? "全部车长" : "先选车型"}
                popupProps={{ overlayInnerStyle: { width: 160 } }}
                onChange={(value) => {
                  const next = value == null || value === "" ? undefined : `${value}`
                  setVehicleLength(next)
                }}
              />
            </label>
          </div>
          <div className="dispatch-setup__filter-actions">
            <span className="dispatch-setup__filter-count">可派 {total} 人</span>
            <div className="dispatch-setup__filter-btns">
              <Button variant="outline" icon={<RefreshIcon />} onClick={handleReset}>
                重置
              </Button>
              <Button theme="primary" loading={loading} icon={<SearchIcon />} onClick={handleSearch}>
                查询
              </Button>
            </div>
          </div>
        </div>

        <div className={`dispatch-setup__card-grid${loading ? " is-loading" : ""}`}>
          {rows.map((vehicle) => {
            const active = `${row.vehicleId}` === `${vehicle.vehicleId}`
            const vehicleTaken = takenVehicleIds?.has(`${vehicle.vehicleId}`) ?? false
            const driverTaken =
              vehicle.driverId != null &&
              vehicle.driverId !== "" &&
              (takenDriverIds?.has(`${vehicle.driverId}`) ?? false)
            const taken = !active && (vehicleTaken || driverTaken)
            const name = vehicle.driverName?.trim() || "-"
            const avatar = name.slice(0, 1)
            return (
              <button
                key={`${vehicle.vehicleId}`}
                type="button"
                disabled={taken}
                className={`dispatch-setup__driver-card${active ? " is-active" : ""}${taken ? " is-taken" : ""}`}
                onClick={() => {
                  if (taken) return
                  commitVehicle(vehicle, handlePick)
                  setVisible(false)
                }}
              >
                <div className="dispatch-setup__driver-card-head">
                  <div className="dispatch-setup__driver-card-identity">
                    <span className="dispatch-setup__driver-avatar" aria-hidden>
                      {avatar}
                    </span>
                    <div className="dispatch-setup__driver-card-title">
                      <div className="dispatch-setup__driver-card-name-row">
                        <span className="dispatch-setup__driver-card-name">{name}</span>
                        {active ? (
                          <Tag size="small" theme="primary" variant="light">
                            已选
                          </Tag>
                        ) : null}
                      </div>
                      <span className="dispatch-setup__driver-card-plate">{vehicle.plateNo || "暂无车牌"}</span>
                    </div>
                  </div>
                  <Tag
                    size="small"
                    variant={taken ? "light" : "outline"}
                    theme={taken ? "warning" : "success"}
                  >
                    {taken ? "已被选" : "空闲"}
                  </Tag>
                </div>

                <div className="dispatch-setup__driver-card-fields">
                  <div className="dispatch-setup__driver-field">
                    <span className="dispatch-setup__driver-field-label">司机姓名</span>
                    <span className="dispatch-setup__driver-field-value">{name}</span>
                  </div>
                  <div className="dispatch-setup__driver-field">
                    <span className="dispatch-setup__driver-field-label">司机电话</span>
                    <span className="dispatch-setup__driver-field-value">{vehicle.driverPhone || "-"}</span>
                  </div>
                  <div className="dispatch-setup__driver-field">
                    <span className="dispatch-setup__driver-field-label">车辆类型</span>
                    <span className="dispatch-setup__driver-field-value">
                      {labelType(vehicle.vehicleType ? `${vehicle.vehicleType}` : undefined)}
                    </span>
                  </div>
                  <div className="dispatch-setup__driver-field">
                    <span className="dispatch-setup__driver-field-label">车辆长度</span>
                    <span className="dispatch-setup__driver-field-value">
                      {labelLength(vehicle.vehicleLength ? `${vehicle.vehicleLength}` : undefined)}
                    </span>
                  </div>
                </div>
              </button>
            )
          })}
          {!loading && !rows.length ? <div className="dispatch-setup__card-empty">暂无匹配的可派司机</div> : null}
        </div>

        <div className="dispatch-setup__card-pagination">
          <Pagination
            size="small"
            total={total}
            pageSize={pageSize}
            current={pageNum}
            showPageSize={false}
            showPreviousAndNextBtn
            showJumper={false}
            totalContent
            onCurrentChange={(next) => void loadPage(next, currentFilters)}
          />
        </div>
      </BasicDialog>
    </div>
  )
})
