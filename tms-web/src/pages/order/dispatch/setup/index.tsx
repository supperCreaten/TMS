import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Button,
  DatePicker,
  Form,
  InputNumber,
  Loading,
  MessagePlugin,
  Radio,
  Tag,
  Textarea,
  type FormRules,
  type TableProps,
} from "tdesign-react";
import {
  getOrderDetail,
  dispatchVehiclesOrder,
  publishGrabOrder,
} from "@/api/order";
import {
  CartIcon,
  CheckCircleIcon,
  LocationIcon,
  TimeIcon,
  UserIcon,
} from "tdesign-icons-react";
import BasicDialog from "@/components/BasicDialog";
import TruckSvgIcon from "@/icons/svg/vehicle.svg?react";
import BasicTable, { type BasicTableRef } from "@/components/BasicTable";
import type { OrderCargoItem, OrderDetail } from "@/interface";
import { getOrderStatusTagTheme } from "@/pages/order/constants";
import {
  DISPATCH_SETTLE_OPTIONS,
  maskPhone,
  SCHEDULING_METHOD,
  type DispatchCargoRow,
  type SchedulingMethod,
} from "../constants";
import AssignDriverPicker from "./AssignDriverPicker";
import { GrabVehicleCascader } from "./VehicleAssignCell";
import {
  applySharedTrip,
  isSharedDriverLocked,
  isSharedVehicle,
} from "./shareTrip";
import "./index.css";

type DispatchSetupProps = {
  visible: boolean;
  orderId?: string | number;
  schedulingMethod: SchedulingMethod | string;
  title: string;
  onCancel: () => void;
  onBack: () => void;
  onSuccess: () => void;
};

type GrabFormValues = {
  loadTime?: string;
  quoteAmount?: number;
  settleType?: string;
  driverRemark?: string;
};

const DATE_PICKER_STYLE = { width: 280 };
const INPUT_NUMBER_STYLE = { width: 280 };
const TABLE_PROPS = { size: "small" as const, maxHeight: 260 };

/**
 * 订单货物项转为调度表格行
 *
 * @param item 订单货物
 * @param index 行序号
 * @returns 调度编辑行
 */

function toDispatchCargoRow(
  item: OrderCargoItem,
  index: number,
): DispatchCargoRow {
  return {
    id: `${item?.cargoId ?? item?.id ?? `cargo-${index}`}`,
    cargoId: (item?.cargoId != null && `${item?.cargoId}`) || undefined,
    cargoName: item?.cargoName || "-",
    cargoTypeText: item?.cargoTypeText || "-",
    quantity: `${item?.quantity ?? "-"}`,
    weight: `${item?.weight ?? "-"}`,
    unitText: item?.unitText || "-",
    unit: item?.unit || "-",
    vehicleType: "不限",
    vehicleLength: "不限",
  };
}

/**
 * 路线端点卡片：图标标题 + 城市 + 两行地址 + 联系人
 *
 * @param props 端点类型、城市、地址行与联系人文案
 */
const RoutePoint = memo(function RoutePoint(props: {
  kind: "origin" | "destination";
  label: string;
  city?: string;
  addressLines: string[];
  contactLabel: string;
  contact: string;
}) {
  const { kind, label, city, addressLines, contactLabel, contact } = props;
  return (
    <div className={`dispatch-setup__route-point dispatch-setup__route-point--${kind}`}>
      <div className="dispatch-setup__route-head">
        {kind === "origin" ? (
          <CheckCircleIcon size={16} />
        ) : (
          <LocationIcon size={16} />
        )}
        <span className="dispatch-setup__route-label">{label}</span>
      </div>
      <div className="dispatch-setup__route-city">{city || "-"}</div>
      <div className="dispatch-setup__route-address">
        {addressLines.length ? (
          addressLines.map((line, index) => (
            <div className="dispatch-setup__route-address-line" key={index} title={line}>
              {line}
            </div>
          ))
        ) : (
          <div className="dispatch-setup__route-address-line">-</div>
        )}
      </div>
      <div className="dispatch-setup__route-contact">
        <UserIcon size={15} />
        <span>
          <span className="dispatch-setup__contact-label">{contactLabel}</span> {contact}
        </span>
      </div>
    </div>
  );
});

/**
 * 调度摘要区信息项（图标 + 标签 + 值）
 *
 * @param props 图标、标签与取值
 */
const SummaryItem = memo(function SummaryItem(props: {
  icon: ReactNode;
  label: string;
  value?: string | number | null;
}) {
  const { icon, label, value } = props;
  return (
    <div className="dispatch-setup__item">
      <span className="dispatch-setup__item-icon">{icon}</span>
      <span className="dispatch-setup__item-text">
        <span className="dispatch-setup__label">{label}</span>
        <span className="dispatch-setup__value">{`${value ?? ""}` || "-"}</span>
      </span>
    </div>
  );
});

/** 货车图标：使用项目内更细致的车辆 SVG，避免卡通观感 */
const TruckGlyph = memo(function TruckGlyph(props: { size?: number }) {
  const size = props.size ?? 22;
  return (
    <TruckSvgIcon
      className="dispatch-setup__truck-icon"
      width={size}
      height={size}
      aria-hidden
    />
  );
});

/**
 * 调度第二步：指派本公司司机或发布社会抢单
 *
 * @param props 订单、调度方式与弹窗回调
 */
export default function DispatchSetup(props: DispatchSetupProps) {
  const {
    visible,
    orderId,
    schedulingMethod,
    title,
    onCancel,
    onBack,
    onSuccess,
  } = props;
  const isAssign = schedulingMethod === SCHEDULING_METHOD.assign;
  const tableRef = useRef<BasicTableRef<DispatchCargoRow>>(null);
  const orderRequestIdRef = useRef(0);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [cargoRows, setCargoRows] = useState<DispatchCargoRow[]>([]);
  useEffect(() => {
    if (!visible) {
      setDetail(null);
      setCargoRows([]);
      return;
    }
    if (!orderId) {
      MessagePlugin.warning("缺少订单信息");
      return;
    }
    const requestId = ++orderRequestIdRef.current;
    const init = async () => {
      setLoading(true);
      const res = await getOrderDetail(orderId).finally(() => {
        if (requestId !== orderRequestIdRef.current) return;
        setLoading(false);
      });

      if (requestId !== orderRequestIdRef.current) return;
      setDetail(res ?? null);
      const cargoList = res?.cargoList ?? [];
      setCargoRows(
        (cargoList ?? []).map((item, index) => toDispatchCargoRow(item, index)),
      );
      form.reset();
      form.setFieldsValue({
        loadTime: undefined,
        quoteAmount: undefined,
        settleType: "arrival",
        driverRemark: "",
      });
    };
    init();
  }, [visible, orderId, form]);

  useEffect(() => {
    if (!visible || loading) return;
    tableRef.current?.setTableData(cargoRows);
  }, [visible, loading, cargoRows]);

  /**
   * 更新单行货物并防抖刷新合计
   *
   * @param rowId 行主键
   * @param patch 单元格变更字段
   */

  const commitCargoPatch = useCallback(
    (rowId: string | number, patch: Record<string, string>) => {
      setCargoRows((prev) =>
        prev.map((row) => (row.id === `${rowId}` ? { ...row, ...patch } : row)),
      );
    },
    [],
  );

  /**
   * 更新指派行并同步同车货物司机
   *
   * @param rowId 货物行 id
   * @param patch 车辆/司机变更
   */

  const commitAssignPatch = useCallback(
    (rowId: string | number, patch: Partial<DispatchCargoRow>) => {
      setCargoRows((prev) => applySharedTrip(prev, `${rowId}`, patch));
    },
    [],
  );

  /**
   * 列表表格列配置
   *
   * @returns 表格 columns
   */

  const columns = useMemo<TableProps<DispatchCargoRow>["columns"]>(() => {
    const base: TableProps<DispatchCargoRow>["columns"] = [
      {
        title: "货物名称",
        colKey: "cargoName",
        width: 140,
        align: "center",
        ellipsis: true,
      },
      {
        title: "货物类型",
        colKey: "cargoTypeText",
        width: 140,
        align: "center",
        ellipsis: true,
      },
      { title: "件数", colKey: "quantity", width: 80, align: "center" },
      { title: "重量(kg)", colKey: "weight", width: 100, align: "center" },
      { title: "单位", colKey: "unitText", width: 80, align: "center" },
    ];

    if (!isAssign) {
      return [
        ...base,
        {
          title: "需求车型",
          colKey: "vehicleType",
          width: 280,
          cell: ({ row }) => (
            <GrabVehicleCascader
              rowId={row.id}
              vehicleType={row.vehicleType}
              vehicleLength={row.vehicleLength}
              onCommit={commitCargoPatch}
            />
          ),
        },
      ];
    }

    return [
      ...base,
      {
        title: "指派司机",
        colKey: "driverId",
        width: 460,
        cell: ({ row }) => {
          const shared = isSharedVehicle(cargoRows, row);
          const locked = isSharedDriverLocked(cargoRows, row);
          const takenVehicleIds = new Set(
            cargoRows
              .filter((item) => item.id !== row.id && item.vehicleId != null && item.vehicleId !== "")
              .map((item) => `${item.vehicleId}`),
          );
          const takenDriverIds = new Set(
            cargoRows
              .filter((item) => item.id !== row.id && item.driverId != null && item.driverId !== "")
              .map((item) => `${item.driverId}`),
          );
          return (
            <AssignDriverPicker
              rowId={row.id}
              row={row}
              driverLocked={locked}
              sharedTip={
                shared
                  ? locked
                    ? "与同车货物同一司机"
                    : "同车货物共用这名司机"
                  : undefined
              }
              takenVehicleIds={takenVehicleIds}
              takenDriverIds={takenDriverIds}
              onCommit={commitAssignPatch}
            />
          );
        },
      },
    ];
  }, [cargoRows, commitAssignPatch, commitCargoPatch, isAssign]);

  const rules = useMemo(() => {
    const base: FormRules<GrabFormValues> = {
      loadTime: [{ required: true, message: "请选择装货时间" }],
    };
    if (isAssign) return base;
    base.quoteAmount = [
      { required: true, message: "请输入报价" },
      {
        validator: (val: unknown) => {
          if (val == null || val === "") {
            return {
              result: false,
              message: "请输入报价",
              type: "error" as const,
            };
          }
          const amount = +`${val}`;
          if (!(amount > 0)) {
            return {
              result: false,
              message: "报价须大于 0",
              type: "error" as const,
            };
          }
          return true;
        },
      },
    ];
    base.settleType = [{ required: true, message: "请选择结算方式" }];
    return base;
  }, [isAssign]);

  /**
   * 校验调度货物行是否已选车/司机
   *
   * @returns 是否通过校验
   */

  const validateCargoRows = useCallback(() => {
    const rows = cargoRows;
    if (!rows.length) {
      MessagePlugin.warning("订单暂无货物明细，无法调度");
      return false;
    }
    if (isAssign) {
      const missingVehicle = rows.find(
        (row) => row.vehicleId == null || row.vehicleId === "",
      );
      if (missingVehicle) {
        MessagePlugin.warning(
          `请为「${missingVehicle.cargoName ?? "货物"}」选择车辆`,
        );
        return false;
      }
      const missingDriver = rows.find(
        (row) => row.driverId == null || row.driverId === "",
      );
      if (missingDriver) {
        MessagePlugin.warning(
          `「${missingDriver.cargoName ?? "货物"}」绑定司机不可用，请另选本趟司机`,
        );
        return false;
      }
    }
    return true;
  }, [cargoRows, isAssign]);

  /**
   * 校验装货表单与货物行后提交指派或发布抢单
   */

  const handleSubmit = useCallback(async () => {
    const values = await form.validate();
    if (values !== true) return;
    if (!validateCargoRows()) return;

    setSubmitting(true);
    try {
      if (isAssign) {
        await dispatchVehiclesOrder({
          orderId,
          cargoList: cargoRows.map((row) => ({
            cargoId: row.cargoId,
            vehicleId: row.vehicleId,
            driverId: row.driverId,
          })),
        });
        MessagePlugin.success("指派成功");
      } else {
        const grabValues = form.getFieldsValue(true) as GrabFormValues;
        await publishGrabOrder({
          orderId,
          loadTime: grabValues.loadTime,
          quoteAmount: grabValues.quoteAmount,
          settleType: grabValues.settleType,
          driverRemark: grabValues.driverRemark,
          cargoList: cargoRows.map((row) => ({
            cargoId: row.cargoId,
            vehicleType: row.vehicleType,
            vehicleLength: row.vehicleLength,
          })),
        });
        MessagePlugin.success("发布抢单成功");
      }
      onSuccess();
    } finally {
      setSubmitting(false);
    }
  }, [cargoRows, form, isAssign, onSuccess, orderId, validateCargoRows]);

  /**
   * 联系人展示文案：姓名 + 脱敏电话
   *
   * @param name 姓名
   * @param phone 电话
   * @returns 姓名与脱敏电话
   */

  const formatContact = (name?: string, phone?: string) => {
    const text = [name, maskPhone(phone)]
      .filter((part) => part != null && part !== "")
      .join(" ");
    return text || "-";
  };

  /** 寄件人（发货方）展示文案 */
  const senderText = useMemo(
    () => formatContact(detail?.senderName, detail?.senderPhone),
    [detail?.senderName, detail?.senderPhone],
  );

  /** 收货人展示文案 */
  const receiverText = useMemo(
    () => formatContact(detail?.receiverName, detail?.receiverPhone),
    [detail?.receiverName, detail?.receiverPhone],
  );

  /**
   * 把「省市区 + 详细地址」的完整地址拆成卡片用的两行：
   * 去掉省/市前缀后，以第一个「号」为界分成「区+路+门牌」与「后续位置」。
   */
  const splitRouteAddress = useCallback(
    (address?: string, province?: string, city?: string): string[] => {
      let rest = address || "";
      for (const prefix of [province, city]) {
        if (prefix && rest.startsWith(prefix)) rest = rest.slice(prefix.length);
      }
      const idx = rest.indexOf("号");
      if (idx >= 0) {
        return [rest.slice(0, idx + 1), rest.slice(idx + 1)].filter(
          (part) => part.trim() !== "",
        );
      }
      return rest ? [rest] : [];
    },
    [],
  );

  /** 城市短名：去掉结尾的「市/地区」 */
  const shortCity = useCallback(
    (city?: string) => (city ? city.replace(/[市地区]$/, "") : ""),
    [],
  );

  /**
   * 从完整地址兜底解析省/市/区文本：
   * 接口未返回城市字段时，用「XX省XX市XX区」前缀补齐。
   */
  const resolveArea = useCallback(
    (address?: string, province?: string, city?: string) => {
      let p = province;
      let c = city;
      if (address) {
        const match = address.match(/^(.+?省)?(.+?市)?(.+?区)?/);
        if (match) {
          if (!p && match[1]) p = match[1];
          if (!c && match[2]) c = match[2];
        }
      }
      return { province: p, city: c };
    },
    [],
  );

  /** 起运地卡片数据 */
  const originPoint = useMemo(() => {
    const area = resolveArea(
      detail?.senderAddress,
      detail?.originProvinceText,
      detail?.originCityText,
    );
    return {
      city: shortCity(area.city),
      addressLines: splitRouteAddress(
        detail?.senderAddress,
        area.province,
        area.city,
      ),
    };
  }, [
    detail?.senderAddress,
    detail?.originProvinceText,
    detail?.originCityText,
    resolveArea,
    shortCity,
    splitRouteAddress,
  ]);

  /** 目的地卡片数据 */
  const destinationPoint = useMemo(() => {
    const area = resolveArea(
      detail?.receiverAddress,
      detail?.destinationProvinceText,
      detail?.destinationCityText,
    );
    return {
      city: shortCity(area.city),
      addressLines: splitRouteAddress(
        detail?.receiverAddress,
        area.province,
        area.city,
      ),
    };
  }, [
    detail?.receiverAddress,
    detail?.destinationProvinceText,
    detail?.destinationCityText,
    resolveArea,
    shortCity,
    splitRouteAddress,
  ]);

  /**
   * 订单备注渲染：第一句里的路线（含箭头）高亮显示，箭头两侧补空格
   */
  const remarkNode = useMemo(() => {
    const text = detail?.remark;
    if (!text) return null;
    const periodIdx = text.indexOf("。");
    const first = periodIdx >= 0 ? text.slice(0, periodIdx) : text;
    const rest = periodIdx >= 0 ? text.slice(periodIdx + 1) : "";
    const colonIdx = first.indexOf("：");
    const hasArrow = first.includes("→");
    if (colonIdx < 0 || !hasArrow) return <>{text}</>;
    const prefix = first.slice(0, colonIdx + 1);
    const route = first.slice(colonIdx + 1).replace(/→/g, " → ");
    return (
      <>
        {prefix}
        <span className="dispatch-setup__remark-route">{route}</span>
        {periodIdx >= 0 ? "。" : ""}
        {rest}
      </>
    );
  }, [detail?.remark]);
  /**
   * 总重量展示文案
   *
   * @returns 带单位的重量或占位
   */

  const totalWeightText = useMemo(() => {
    if (detail?.totalWeight == null) return "-";
    return `${detail.totalWeight} kg`;
  }, [detail?.totalWeight]);
  /**
   * 订单状态 Tag 主题
   *
   * @returns Tag theme
   */

  const statusTheme = useMemo(
    () => getOrderStatusTagTheme(detail?.orderStatus),
    [detail?.orderStatus],
  );

  /**
   * 弹窗底部操作按钮
   *
   * @returns 底部按钮区
   */

  const footer = useMemo(
    () => (
      <>
        <Button variant="outline" onClick={onBack} disabled={submitting}>
          上一步
        </Button>
        <Button variant="outline" onClick={onCancel} disabled={submitting}>
          取消
        </Button>
        <Button
          theme="primary"
          loading={submitting}
          onClick={() => void handleSubmit()}
        >
          {isAssign ? "确认指派" : "发布抢单"}
        </Button>
      </>
    ),
    [handleSubmit, isAssign, onBack, onCancel, submitting],
  );

  return (
    <BasicDialog
      width={1280}
      visible={visible}
      header={title}
      footer={footer}
      onClose={onCancel}
      confirmLoading={submitting}
    >
      <Loading loading={loading} showOverlay>
        <div className="dispatch-setup__summary">
          <div className="dispatch-setup__summary-head">
            <span className="dispatch-setup__order-badge" aria-hidden>
              <TruckGlyph size={22} />
            </span>
            <span className="dispatch-setup__order-no">
              {detail?.orderNo ?? "-"}
            </span>
            <Tag theme={statusTheme} variant="light" className="dispatch-setup__status">
              {detail?.orderStatusText ?? "-"}
            </Tag>
            <span className="dispatch-setup__meta">
              下单时间：{detail?.createTime ?? detail?.orderTime ?? "-"}
            </span>
          </div>
          <div className="dispatch-setup__route">
            <RoutePoint
              kind="origin"
              label="始发地"
              city={originPoint.city}
              addressLines={originPoint.addressLines}
              contactLabel="联系人"
              contact={senderText}
            />
            <div className="dispatch-setup__route-arrow" aria-hidden>
              <TruckGlyph size={20} />
            </div>
            <RoutePoint
              kind="destination"
              label="目的地"
              city={destinationPoint.city}
              addressLines={destinationPoint.addressLines}
              contactLabel="收货人"
              contact={receiverText}
            />
          </div>
          <div className="dispatch-setup__info-row">
            <SummaryItem
              icon={<TimeIcon size={18} />}
              label="客户期望送达时间"
              value={detail?.expectArriveTime ?? "-"}
            />
            <SummaryItem icon={<CartIcon size={18} />} label="总重量" value={totalWeightText} />
          </div>
          {remarkNode ? (
            <div className="dispatch-setup__remark">
              <span className="dispatch-setup__remark-label">订单备注</span>
              <span className="dispatch-setup__remark-text">{remarkNode}</span>
            </div>
          ) : null}
        </div>

        <div className="dispatch-setup__section-title">
          {isAssign ? "指派设置" : "抢单设置"}
        </div>

        <Form
          form={form}
          labelWidth={110}
          rules={rules}
          className="dispatch-setup__form"
        >
          <Form.FormItem label="装货时间" name="loadTime" requiredMark>
            <DatePicker
              enableTimePicker
              clearable
              allowInput
              placeholder="请选择装货时间"
              format="YYYY-MM-DD HH:mm:ss"
              valueType="YYYY-MM-DD HH:mm:ss"
              style={DATE_PICKER_STYLE}
            />
          </Form.FormItem>

          {!isAssign && (
            <>
              <Form.FormItem
                label="报价（元）"
                name="quoteAmount"
                requiredMark
                help="整单报价，请填写司机实际到手金额"
              >
                <InputNumber
                  theme="normal"
                  min={0}
                  decimalPlaces={2}
                  placeholder="请输入金额"
                  style={INPUT_NUMBER_STYLE}
                />
              </Form.FormItem>
              <Form.FormItem label="结算方式" name="settleType" requiredMark>
                <Radio.Group>
                  {DISPATCH_SETTLE_OPTIONS.map((item) => (
                    <Radio key={item.value} value={item.value}>
                      {item.label}
                    </Radio>
                  ))}
                </Radio.Group>
              </Form.FormItem>
              <Form.FormItem label="对司机可见备注" name="driverRemark">
                <Textarea
                  placeholder="选填，司机端可见"
                  maxlength={200}
                  autosize={{ minRows: 2, maxRows: 4 }}
                />
              </Form.FormItem>
            </>
          )}
        </Form>

        <div className="dispatch-setup__table-wrap">
          <BasicTable<DispatchCargoRow>
            ref={tableRef}
            rowKey="id"
            columns={columns}
            showPagination={false}
            height={260}
            tableProps={TABLE_PROPS}
          />
        </div>
        <div className="dispatch-setup__table-tip">
          {isAssign
            ? "点击选择本趟司机，按车型/车长筛选后点选卡片；提交绑定 driverId + vehicleId。多件货选同一辆车会合并为一张运单。"
            : "按车型 → 车长选择需求，将一并发布给社会司机查看。"}
        </div>
      </Loading>
    </BasicDialog>
  );
}
