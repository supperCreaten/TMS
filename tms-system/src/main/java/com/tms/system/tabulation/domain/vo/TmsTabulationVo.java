package com.tms.system.tabulation.domain.vo;

import java.math.BigDecimal;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.tms.common.annotation.Excel;
import com.tms.common.annotation.Excel.Type;
import com.tms.system.order.domain.vo.TmsOrderVo;
import lombok.Data;

/**
 * 运单列表/详情/导出（字段对齐 tms_tabulation）
 */
@Data
public class TmsTabulationVo {
    /** 运单ID */
    private Long waybillId;

    @Excel(name = "运单号", sort = 1, type = Type.EXPORT)
    /** 运单号 */
    private String waybillNo;

    /** 订单ID */
    private Long orderId;

    @Excel(name = "订单号", sort = 2, type = Type.EXPORT)
    /** 订单号 */
    private String orderNo;

    /** 运单状态 */
    private String waybillStatus;

    @Excel(name = "运单状态", sort = 3, type = Type.EXPORT)
    /** 运单状态中文 */
    private String waybillStatusText;

    /** 要求运输时长（小时） */
    private BigDecimal transportLimitHours;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @Excel(name = "实际发货时间", sort = 4, dateFormat = "yyyy-MM-dd HH:mm:ss", type = Type.EXPORT)
    /** 实际发货时间 */
    private Date actualShipTime;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @Excel(name = "实际收货时间", sort = 5, dateFormat = "yyyy-MM-dd HH:mm:ss", type = Type.EXPORT)
    /** 实际收货时间 */
    private Date actualReceiveTime;

    /** 执行司机系统用户ID */
    private Long userId;

    @Excel(name = "司机", sort = 6, type = Type.EXPORT)
    /** 司机姓名 */
    private String driverName;

    @Excel(name = "司机电话", sort = 7, type = Type.EXPORT)
    /** 司机电话 */
    private String driverPhone;

    @Excel(name = "车牌号", sort = 8, type = Type.EXPORT)
    /** 车牌号 */
    private String plateNo;

    /** 车辆id */
    private String vehicleId;

    @Excel(name = "货物名称", sort = 10, type = Type.EXPORT)
    /** 本运单货物名称，多件货用顿号拼接 */
    private String cargoName;

    @Excel(name = "货物数量", sort = 11, type = Type.EXPORT)
    /** 本运单货物数量合计 */
    private BigDecimal cargoQuantity;

    @Excel(name = "货物重量(kg)", sort = 12, type = Type.EXPORT)
    /** 本运单货物重量合计 */
    private BigDecimal cargoWeight;

    /** 备注 */
    private String remark;

    /** 创建者 */
    private String createBy;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @Excel(name = "创建时间", sort = 9, dateFormat = "yyyy-MM-dd HH:mm:ss", type = Type.EXPORT)
    /** 创建时间 */
    private Date createTime;

    /** 关联订单（联查 tms_order） */
    private TmsOrderVo order;
}
