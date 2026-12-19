package com.tms.system.tabulation.domain.vo;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.tms.common.annotation.Excel;
import com.tms.common.annotation.Excel.Type;
import com.tms.system.order.domain.vo.TmsOrderCargoVo;
import com.tms.system.order.domain.vo.TmsOrderVo;
import com.tms.system.tabulation.domain.enums.TabulationStatus;
import lombok.Data;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 运单列表/详情。库表存 orderId、driverId、vehicleId；展示字段由 LEFT JOIN 扁平映射。
 */
@Data
public class TmsTabulationVo {
    /**
     * 运单ID
     */
    private Long waybillId;

    @Excel(name = "运单号", sort = 1, type = Type.EXPORT)
    private String waybillNo;

    /**
     * 订单ID（入库）
     */
    private Long orderId;

    @Excel(name = "订单号", sort = 2, type = Type.EXPORT)
    /** 关联订单号*/
    private String orderNo;

    /**
     * 关联订单展示信息（LEFT JOIN tms_order，含起终点 originText / destinationText）
     */
    private TmsOrderVo order;

    /**
     * 执行司机档案ID（入库）
     */
    private Long driverId;

    /**
     * 执行车辆ID（入库）
     */
    private Long vehicleId;

    /**
     * 运单状态
     */
    private String waybillStatus;

    @Excel(name = "运单状态", sort = 3, type = Type.EXPORT)
    private String waybillStatusText;

    /**
     * 设置运单状态并同步中文文案（枚举回显）
     */
    public void setWaybillStatus(String waybillStatus) {
        this.waybillStatus = waybillStatus;
        this.waybillStatusText = TabulationStatus.getInfoByCode(waybillStatus);
    }

    /**
     * 运单状态中文（优先缓存值，否则按枚举回显）
     */
    public String getWaybillStatusText() {
        if (waybillStatusText != null && !waybillStatusText.isEmpty()) {
            return waybillStatusText;
        }
        return TabulationStatus.getInfoByCode(waybillStatus);
    }

    private BigDecimal transportLimitHours;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @Excel(name = "实际发货时间", sort = 9, dateFormat = "yyyy-MM-dd HH:mm:ss", type = Type.EXPORT)
    private Date actualShipTime;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @Excel(name = "实际收货时间", sort = 10, dateFormat = "yyyy-MM-dd HH:mm:ss", type = Type.EXPORT)
    private Date actualReceiveTime;

    /**
     * 司机绑定系统用户（LEFT JOIN）
     */
    private Long userId;

    @Excel(name = "司机", sort = 4, type = Type.EXPORT)
    /** 司机姓名（LEFT JOIN） */
    private String driverName;

    @Excel(name = "司机电话", sort = 5, type = Type.EXPORT)
    /** 司机电话（LEFT JOIN） */
    private String driverPhone;

    @Excel(name = "车牌号", sort = 6, type = Type.EXPORT)
    /**
     * 车牌号（LEFT JOIN tms_vehicle）
     */
    private String plateNo;

    @Excel(name = "货物名称", sort = 7, type = Type.EXPORT)
    private String cargoName;

    @Excel(name = "货物数量", sort = 8, type = Type.EXPORT)
    private BigDecimal cargoQuantity;

    @Excel(name = "货物重量(kg)", sort = 11, type = Type.EXPORT)
    private BigDecimal cargoWeight;

    private List<TmsOrderCargoVo> cargoList;

    private String remark;

    private String createBy;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @Excel(name = "创建时间", sort = 12, dateFormat = "yyyy-MM-dd HH:mm:ss", type = Type.EXPORT)
    private Date createTime;
}